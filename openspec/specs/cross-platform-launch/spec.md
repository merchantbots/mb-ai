# cross-platform-launch Specification

## Purpose
TBD - created by archiving change windows-support. Update Purpose after archive.
## Requirements
### Requirement: Command-line length safety

The launcher SHALL NOT pass the system prompt to `claude` inline on argv. Because the prompt is
large (~30 KB) and Windows caps a process command line at 32,767 characters, the launcher SHALL
write the system prompt to a file and pass it with `--system-prompt-file`, which replaces the
default prompt. The prompt file is not secret and needs no restricted mode.

#### Scenario: Large system prompt launches on Windows

- **WHEN** the launcher starts `claude` on Windows with the backend's ~30 KB system prompt
- **THEN** the prompt is written to a file and passed via `--system-prompt-file`, the command line
  stays well under the 32,767-character limit, and `claude` starts (no `spawn ENAMETOOLONG`)

### Requirement: OS keychain secret storage

The launcher SHALL store and read the backend token through the operating system's credential
store (Windows Credential Manager, macOS Keychain, Linux Secret Service), keyed by backend host.
A keychain read failure SHALL degrade silently to "no token". A keychain write failure SHALL NOT
abort the session: it SHALL warn (naming the credential store and the `MB_AI_TOKEN` fallback) and
continue with the token already obtained in memory, and SHALL NOT print the token.

#### Scenario: Token persists across runs via the keychain

- **WHEN** a user logs in on a platform with a working keychain and later runs `mb-ai` again
- **THEN** the token is read back from the keychain and no re-login is prompted

#### Scenario: Keychain write is blocked or restricted

- **WHEN** `mb-ai login` succeeds against the backend but the keychain write fails (locked,
  disabled, or policy-restricted)
- **THEN** the launcher warns that the login was not saved, continues the current session with the
  in-memory token, and tells the user they will be prompted again next run or can set
  `MB_AI_TOKEN=<jwt>`

#### Scenario: Environment token bypasses the keychain

- **WHEN** `MB_AI_TOKEN` is set
- **THEN** the launcher uses it and never reads or writes the keychain

### Requirement: Cross-platform skills extraction

The launcher SHALL unpack the skills plugin bundle using the system `tar`, and SHALL fall back to
passing a `.zip` bundle directly to `claude --plugin-dir` when `tar` cannot read it. A missing
`tar` or a failed extraction SHALL degrade to launching without skills, never block the session.

#### Scenario: Gzip tarball is extracted to a plugin folder

- **WHEN** the bundle is a `.tar.gz` and `tar` is present
- **THEN** it is extracted to a plugin folder whose `.claude-plugin/plugin.json` is passed to
  `claude --plugin-dir`

#### Scenario: Zip bundle on a tar that cannot read zip

- **WHEN** the bundle is a `.zip` and the system `tar` cannot read zip (e.g. GNU tar on Linux)
- **THEN** the launcher keeps the `.zip` and passes it to `claude --plugin-dir`, and skills load

#### Scenario: Extraction fails entirely

- **WHEN** `tar` is absent and the bundle is not a usable zip
- **THEN** the launcher warns and continues the session without skills

### Requirement: Token file protection

The launcher SHALL write `servers.json` with mode `0o600` on POSIX systems. On Windows, where Unix
mode bits are not honored, the file SHALL rely on the default user-profile ACL. The backend token
SHALL only ever be written into this file, never into argv or logs.

#### Scenario: servers.json is owner-only on POSIX

- **WHEN** the launcher writes `servers.json` on macOS or Linux
- **THEN** the file mode is `0o600` and contains the substituted token (no `${MB_TOKEN}`
  placeholder)

### Requirement: Claude binary resolution and guidance

The launcher SHALL exec `claude` resolving the platform's executable extension (e.g. `claude.exe`
via PATHEXT on Windows). When `claude` is not found on PATH, the error SHALL name the install
method for each platform, including the native Windows installer.

#### Scenario: claude is missing on Windows

- **WHEN** `mb-ai` is run on Windows with no `claude` on PATH
- **THEN** the launcher exits with a message that includes the native Windows installer command

### Requirement: Readiness diagnostics

`mb-ai doctor` SHALL report whether `claude` and `tar` are present on PATH, so a platform gap is
visible without launching a session.

#### Scenario: doctor reports external binaries

- **WHEN** a user runs `mb-ai doctor`
- **THEN** the output includes a `claude` line and a `tar` line, each showing a version string or a
  "not found" hint

