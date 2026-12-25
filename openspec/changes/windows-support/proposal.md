## Why

`mb-ai` was built and validated on macOS, but it must run on **native Windows** for a teammate
(EQU-1105). Claude Code itself now runs natively on Windows 10 1809+ (WSL optional), so native
Windows — not WSL — is the target. This change audits every place the launcher touches the OS and
closes the gaps so a Windows (or Linux) desktop gets the same behavior macOS already has.

## What Changes

- **The system prompt is passed by file, not inline.** The ~30 KB prompt passed inline via
  `--system-prompt "<prompt>"` overflows Windows' 32 KB command-line limit, so every launch died
  with `spawn ENAMETOOLONG` (found during Windows testing — a hard, platform-specific crash).
  `launch.ts` now writes the prompt to `system-prompt.txt` (next to `servers.json`) and passes
  `--system-prompt-file`, which replaces the default prompt identically. Keeps argv small on every
  OS; macOS/Linux were unaffected only because their arg limit is megabytes.
- **Keychain write failures are handled.** `setToken` previously let a native keyring error escape
  raw (e.g. `KeyRevoked`) and aborted the run. It's now best-effort: on a write failure it warns
  (naming the OS credential store and the `MB_AI_TOKEN` fallback) and continues the session with
  the token just obtained — so the locked-down-corporate-Windows case still works (re-login next
  run, or set `MB_AI_TOKEN` to stop the prompts).
- **`mb-ai doctor` gained a `tar` readiness line** next to `claude`, so the one OS binary skills
  extraction depends on is visible in the diagnostics on every platform.
- **The `claude`-not-found message names the native Windows installer** (`irm …/install.ps1`),
  not just the npm command.
- **The `servers.json` mode-600 / Windows-ACL reality is documented** at the write site.
- **OpenSpec is introduced as the spec convention** for this repo, and this change is its first
  proposal.

No happy-path behavior changes — all additive hardening and diagnostics. No new runtime deps.

## Capabilities

### New Capabilities
- `cross-platform-launch`: the launcher behaves correctly and fails legibly on Windows, macOS, and
  Linux desktops — secret storage, skills extraction, token-file protection, `claude` resolution,
  and readiness diagnostics.

### Modified Capabilities
<!-- none — openspec/specs/ is empty; this is the first spec. -->

## Impact

- Code: `src/session.ts` (keychain write guard), `src/launch.ts` (installer hint + ACL note),
  `src/commands/doctor.ts` (`tar` line).
- Dependencies: none added. Relies on `@napi-rs/keyring` (ships prebuilt win32/darwin/linux
  binaries) and the system `tar` (present on Win10 1809+, macOS, Linux).
- Docs/process: new `openspec/` tree and Claude OpenSpec skills under `.claude/`.
- Not yet closed: live Windows Credential Manager round-trip (needs a real Windows box) and a
  Windows-runnable smoke test (current `it-smoke.mjs` is bash/`chmod`-based).
