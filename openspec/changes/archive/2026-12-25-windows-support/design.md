## Context

`mb-ai` is a thin Node/TypeScript launcher. Its only platform-specific surfaces are:

1. **Secret storage** — `@napi-rs/keyring` (`src/session.ts`), mapping to Windows Credential
   Manager / macOS Keychain / Linux Secret Service.
2. **Skills extraction** — a shell-out to `tar` (`src/skills.ts`), the only external binary besides
   `claude`.
3. **Child-process launch of `claude`** — `execa('claude', …)` in `src/launch.ts` / `doctor.ts`.
4. **Token-file protection** — `writeFileSync(servers.json, { mode: 0o600 })` in `src/launch.ts`.
5. **Path handling** — `node:os` `homedir()` + `node:path` `join()` (already portable).
6. **Command-line length** — the `claude` argv (`src/launch.ts`), especially the ~30 KB system
   prompt, against Windows' 32,767-char `CreateProcess` limit.

Validated end-to-end on Ubuntu (Google Cloud Shell) via the real install path
(`npm pack` → `npm i -g <tarball>` → `mb-ai`): launch, profile fetch, `servers.json`
token-bake + mode 600, MCP round-trip (`whoami`), skills load, status-line → usage pipeline, and
interactive `mb-ai login` backend auth all passed. Then on a real Windows box the inline system
prompt hit `spawn ENAMETOOLONG` — surface 6 above, which no non-Windows host exposes (their arg
limit is megabytes). The keychain **write** is the only remaining step a headless Linux box can't
exercise (no Secret Service) — that's the Windows box's job.

## Goals / Non-Goals

**Goals:**
- Native Windows 10 1809+ runs `mb-ai` with the same behavior as macOS.
- Platform failures are legible and point to a fix (especially restricted corporate Windows).
- Zero new runtime dependencies; the prebuilt-tarball install model keeps working under npm
  script-blocking.

**Non-Goals:**
- Windows file ACL hardening of `servers.json` (the default user-profile ACL is adequate).
- Supporting headless Linux as a deployment target (no OS keychain there).
- Replacing the `tar` shell-out with in-process extraction (not needed; see Decisions).

## Decisions

- **System prompt goes to `claude` by file (`--system-prompt-file`), never inline.** Inline, the
  ~30 KB prompt blew Windows' 32 KB command-line limit (`spawn ENAMETOOLONG`). `--system-prompt-file`
  replaces the default prompt with identical semantics and is already verified against real `claude`
  in `scripts/verify-flags.sh`. The file sits next to `servers.json`; it isn't secret, so no locked
  mode. We did not file-ify `--settings` too (it's ~4 KB — removing the prompt leaves argv ~5 KB,
  far under the limit); revisit only if the status line ever grows large.
- **Keychain stays abstracted by `@napi-rs/keyring`.** It ships prebuilt `win32-x64`,
  `win32-arm64`, and `win32-ia32` binaries, resolved via optional dependencies with no postinstall,
  so it installs cleanly even when npm blocks install scripts. We add a write-failure guard rather
  than a new backend.
- **Skills `tar` shell-out is kept (path A), not replaced with a JS extractor (path B).** `tar`
  ships on Win10 1809+ (bsdtar, reads gzip *and* zip), macOS (bsdtar), and Linux (GNU tar). When
  `tar` can't read a `.zip` (GNU tar on Linux), the existing zip fallback hands the archive to
  `claude --plugin-dir` as-is, which loads it — verified with 23 skills loading on Linux. A JS
  unzip dependency would be solving a non-problem. Path B is revisited only if a real Windows box
  shows `tar.exe` is unreliable.
- **`servers.json` keeps `mode: 0o600`.** It's correct on POSIX and a harmless no-op on Windows,
  where the file inherits the user-profile ACL (user + SYSTEM + Admins). `icacls` hardening is a
  documented future option, not shipped.
- **`execa` resolves `claude.exe` via PATHEXT** (execa ≥ 9) — no code change; only the not-found
  message is improved.

## Risks / Trade-offs

- **Keychain write on restricted Windows**: if Credential Manager is disabled by group policy, the
  write is best-effort — the launcher warns (with the `MB_AI_TOKEN` fallback) and continues the
  current session with the token it just obtained, so the user isn't locked out. Only persistence
  across runs is lost (re-login next time). The token is never printed.
- **`tar.exe` absence** (pre-1809 or a stripped PATH): skills degrade gracefully to "launch without
  skills" with a warning; the session is never blocked. Below Claude Code's own OS floor anyway.
- **Unverified until the Windows box**: the live Credential Manager round-trip and `tar.exe`
  behavior. Everything else is proven on Linux + macOS.
