import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { execa } from 'execa'
import { VERSION, INSTALL_COMMAND } from './version'
import { MbError } from './errors'
import { debug } from './log'
import { serversJsonPath, ensureDirs, rateLimitsPath } from './config'
import type { Profile } from './profile'

// ── Version gate ─────────────────────────────────────────────────────────────
function parse(v: string): [number, number, number] {
  const core = v.trim().replace(/^v/, '').split('-')[0].split('+')[0]
  const [a, b, c] = core.split('.')
  return [Number(a) || 0, Number(b) || 0, Number(c) || 0]
}

/** True if `a` is a lower semver than `b` (compares major.minor.patch). */
export function semverLt(a: string, b: string): boolean {
  const pa = parse(a)
  const pb = parse(b)
  for (let i = 0; i < 3; i++) {
    if (pa[i] < pb[i]) return true
    if (pa[i] > pb[i]) return false
  }
  return false
}

/**
 * Hard gate: refuse to run if the launcher is older than the backend's floor.
 * We do NOT self-update — the user is told exactly how and is responsible for it.
 */
export function assertLauncherVersion(minLauncherVersion: string): void {
  if (semverLt(VERSION, minLauncherVersion)) {
    throw new MbError(
      `mb-ai ${VERSION} is too old — this backend requires ${minLauncherVersion} or newer.\n` +
        `  Update to the latest, then re-run:\n` +
        `    ${INSTALL_COMMAND}`,
      'LAUNCHER_TOO_OLD',
      2,
    )
  }
}

// ── Materialize servers.json ─────────────────────────────────────────────────
const PLACEHOLDER = '${MB_TOKEN}'

/**
 * Substitute the real bearer into `mcpServers[*].headers` and write `servers.json`
 * at mode 600. The token only ever lands in this locked file — never argv or logs.
 * Returns the path to pass to `claude --mcp-config`.
 */
export function writeServersJson(host: string, profile: Profile, token: string): string {
  const servers: Record<string, unknown> = {}
  for (const [name, raw] of Object.entries(profile.mcpServers)) {
    const server: Record<string, unknown> = { ...(raw as Record<string, unknown>) }
    const headers = server.headers as Record<string, string> | undefined
    if (headers) {
      const substituted: Record<string, string> = {}
      for (const [k, v] of Object.entries(headers)) {
        substituted[k] = v.split(PLACEHOLDER).join(token)
      }
      server.headers = substituted
    }
    servers[name] = server
  }

  ensureDirs(host)
  const path = serversJsonPath(host)
  // ponytail: mode 0o600 is a no-op on Windows (NTFS ignores Unix bits); there the token file falls
  // back to the user-profile ACL (user + SYSTEM + Admins — other standard users can't read it).
  // Harden with `icacls` only if that default proves too loose on a real box.
  writeFileSync(path, JSON.stringify({ mcpServers: servers }), { mode: 0o600 })
  return path
}

// ── Exec claude ──────────────────────────────────────────────────────────────
/**
 * Build the `claude` argv from the profile.
 * Order matters: `--allowed-tools` is variadic+greedy, so it goes LAST.
 */
export function buildArgs(profile: Profile, serversPath: string, pluginDirs: string[] = []): string[] {
  const args: string[] = []

  // System prompt: write to a file and pass by path, never inline. The prompt is ~30 KB, and
  // inline `--system-prompt "<prompt>"` overflows Windows' 32 KB command-line limit → the whole
  // launch dies with `spawn ENAMETOOLONG`. A file keeps argv tiny on every OS. `--system-prompt-file`
  // replaces the default prompt, same semantics as the inline form. Not secret, so no locked mode
  // (unlike servers.json); it sits next to servers.json in the backend's cache dir.
  const promptPath = join(dirname(serversPath), 'system-prompt.txt')
  writeFileSync(promptPath, profile.systemPrompt)
  args.push('--system-prompt-file', promptPath)

  // MCP: our servers.json always (token already baked in). Isolation
  // (`--strict-mcp-config`, which makes claude ignore the user's own MCP config)
  // is backend-controlled via the profile flag: defaults ON when the profile is
  // silent, and the flags loop below emits/omits it when it's set explicitly
  // (true → bare flag, false → skipped).
  args.push('--mcp-config', serversPath)
  if (!('strict-mcp-config' in (profile.flags ?? {}))) args.push('--strict-mcp-config')

  // backend-supplied flags (model, permission-mode, …)
  for (const [key, value] of Object.entries(profile.flags ?? {})) {
    if (value === null || value === undefined || value === false) continue
    if (value === true) {
      args.push(`--${key}`)
    } else {
      args.push(`--${key}`, String(value))
    }
  }

  // skills bundle(s) — each `--plugin-dir` takes one path (repeatable), so it's safe before
  // the greedy `--allowed-tools`.
  for (const dir of pluginDirs) args.push('--plugin-dir', dir)

  // server-level grants, e.g. mcp__merchantbots — keep LAST (variadic)
  if (profile.allowedTools.length > 0) {
    args.push('--allowed-tools', ...profile.allowedTools)
  }

  return args
}

/**
 * Spawn the real `claude`, inheriting the terminal. Returns its exit code. `MB_AI_RATE_LIMITS_FILE`
 * tells the harness status line where to record Claude's live rate limits (read by usage.ts).
 */
export async function execClaude(
  profile: Profile,
  serversPath: string,
  pluginDirs: string[] = [],
): Promise<number> {
  const args = buildArgs(profile, serversPath, pluginDirs)
  debug(`exec: claude ${args.map((a) => (a.includes(' ') ? '"…"' : a)).join(' ')}`)
  try {
    const res = await execa('claude', args, {
      stdio: 'inherit',
      env: { MB_AI_RATE_LIMITS_FILE: rateLimitsPath() }, // added to the inherited env
    })
    return res.exitCode ?? 0
  } catch (e: any) {
    if (e?.code === 'ENOENT') {
      throw new MbError(
        '`claude` was not found on PATH. Install Claude Code first:\n' +
          '  Windows:      irm https://claude.ai/install.ps1 | iex   (or: winget install Anthropic.ClaudeCode)\n' +
          '  macOS/Linux:  npm i -g @anthropic-ai/claude-code\n' +
          'Then open a new terminal so the install dir is on PATH.',
        'CLAUDE_NOT_FOUND',
        127,
      )
    }
    // claude ran but exited non-zero → mirror its exit code
    if (typeof e?.exitCode === 'number') return e.exitCode
    throw e
  }
}
