## 1. Launch-time platform fixes

- [x] 1.1 Pass the system prompt with `--system-prompt-file` (written to `system-prompt.txt` next to
      `servers.json`), not inline, so the ~30 KB prompt doesn't exceed Windows' 32 KB command-line
      limit (`spawn ENAMETOOLONG`). Found on a real Windows box (task 4.4).
- [x] 1.2 Make `setToken` in `src/session.ts` best-effort: on a keyring write failure, warn
      (naming the OS credential store and the `MB_AI_TOKEN` fallback) and continue the session with
      the in-memory token, instead of leaking a raw native error or aborting the run
- [x] 1.3 Keep `getToken` degrading silently to `null` (read failures are non-fatal)
- [x] 1.4 Never print the token itself when warning (secrets stay out of logs)

## 2. Diagnostics and messaging

- [x] 2.1 Add a `tar` readiness line to `mb-ai doctor` next to the `claude` line
- [x] 2.2 Name the native Windows installer in the `claude`-not-found error in `src/launch.ts`
- [x] 2.3 Document the `0o600` → Windows-ACL reality at the `servers.json` write site
- [x] 2.4 README: restructure installation into Claude Code / Node.js / mb-ai, each with macOS +
      Windows steps (installers, `winget`, PowerShell execution-policy note); document Credential
      Manager and PowerShell forms of the `MB_AI_TOKEN` / `MB_AI_BACKEND_URL` env knobs

## 3. OpenSpec convention

- [x] 3.1 Initialize OpenSpec (`openspec init`) and fill project context in `openspec/config.yaml`
- [x] 3.2 Author this change's proposal, design, specs, and tasks
- [ ] 3.3 Archive the change (`openspec archive windows-support`) after it merges and is verified

## 4. Verification

- [x] 4.1 `npm run typecheck` and `npm run build` pass
- [x] 4.2 `npm run test:it` passes on POSIX; smoke test asserts `--system-prompt-file` is passed
      and the written prompt file's contents match
- [x] 4.3 Real install path proven on Linux: `npm pack` → `npm i -g <tarball>` → `mb-ai doctor` /
      `mb-ai` (launch, MCP, skills, usage) + interactive `mb-ai login` backend auth
- [x] 4.4 Windows: Credential Manager verified — `MB_AI_TOKEN` empty yet sign-in works (MCP
      `whoami` returned the user); CredMan holds `api.merchantbots.com.mb-ai`. Login wrote it, the
      launch read it back.
- [x] 4.5 Windows (win32 x64): `--system-prompt-file` avoids `ENAMETOOLONG` (30 KB prompt);
      `tar.exe` (bsdtar) extracted skills to a folder (22 loaded); native `claude` resolves; MCP +
      token-bake + usage pipeline all pass

## 5. Follow-ups (not blocking this change)

- [ ] 5.1 Port `scripts/it-smoke.mjs` to a Node/`.cmd` fake-claude stub so `npm run test:it` runs
      on Windows CI
- [ ] 5.2 Optional: `icacls` hardening of `servers.json` on Windows if the default ACL proves too
      loose
