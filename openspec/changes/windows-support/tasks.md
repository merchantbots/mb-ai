## 1. Keychain write hardening

- [x] 1.1 Wrap `setToken` in `src/session.ts` so a keyring write failure throws a clear `MbError`
      (`KEYCHAIN_WRITE_FAILED`) naming the OS credential store and the `MB_AI_TOKEN` fallback
- [x] 1.2 Keep `getToken` degrading silently to `null` (read failures are non-fatal)

## 2. Diagnostics and messaging

- [x] 2.1 Add a `tar` readiness line to `mb-ai doctor` next to the `claude` line
- [x] 2.2 Name the native Windows installer in the `claude`-not-found error in `src/launch.ts`
- [x] 2.3 Document the `0o600` → Windows-ACL reality at the `servers.json` write site

## 3. OpenSpec convention

- [x] 3.1 Initialize OpenSpec (`openspec init`) and fill project context in `openspec/config.yaml`
- [x] 3.2 Author this change's proposal, design, specs, and tasks
- [ ] 3.3 Archive the change (`openspec archive windows-support`) after it merges and is verified

## 4. Verification

- [x] 4.1 `npm run typecheck` and `npm run build` pass
- [x] 4.2 `npm run test:it` (stub-backend + fake-claude smoke test) passes on POSIX
- [x] 4.3 Real install path proven on Linux: `npm pack` → `npm i -g <tarball>` → `mb-ai doctor` /
      `mb-ai` (launch, MCP, skills, usage) + interactive `mb-ai login` backend auth
- [ ] 4.4 Windows: live Credential Manager round-trip — `mb-ai login` then a second run with no
      re-login; `doctor` auth line reads `(keychain)`
- [ ] 4.5 Windows: confirm `tar.exe` + native `claude` resolve and skills load

## 5. Follow-ups (not blocking this change)

- [ ] 5.1 Port `scripts/it-smoke.mjs` to a Node/`.cmd` fake-claude stub so `npm run test:it` runs
      on Windows CI
- [ ] 5.2 Optional: `icacls` hardening of `servers.json` on Windows if the default ACL proves too
      loose
