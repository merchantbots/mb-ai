# mb-ai

A thin launcher for the `claude` CLI (Claude Code). It logs you in to the MerchantBots backend,
fetches your harness profile (system prompt, MCP servers, allowed tools, flags), wires it all
into `claude`, and hands off. The backend controls behavior — you just run `mb-ai`.

Runs on macOS, Linux, and **native Windows** (10 1809+ / Server 2019+ — no WSL required).

## Installation

Three one-time installs: **Claude Code**, **Node.js**, then **mb-ai**.

### 1. Install Claude Code

**macOS:**
```bash
npm install -g @anthropic-ai/claude-code
```

**Windows** (PowerShell) — use the native installer or winget, not npm:
```powershell
irm https://claude.ai/install.ps1 | iex
# or: winget install Anthropic.ClaudeCode
```
> On Windows the npm route (`npm i -g @anthropic-ai/claude-code`) needs its post-install script
> allowed — if the binary doesn't land, add `--allow-scripts=@anthropic-ai/claude-code`. The native
> installer / winget avoid that.

Open a **new terminal** and verify: `claude --version`.

### 2. Install Node.js

mb-ai needs **Node.js ≥ 18.17**.

**macOS:**
```bash
brew install node          # or download from https://nodejs.org
```

**Windows:**
```powershell
winget install OpenJS.NodeJS   # or download from https://nodejs.org
```
Verify: `node -v`.
> Windows: if PowerShell blocks `npm` with *"running scripts is disabled on this system"*, allow
> local scripts once (no admin needed): `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

### 3. Install mb-ai

Install the global `mb-ai` command from the latest prebuilt release — no build step, no npm registry.

**macOS:**
```bash
npm i -g https://github.com/merchantbots/mb-ai/releases/latest/download/mb-ai.tgz
```

**Windows** (PowerShell):
```powershell
npm i -g https://github.com/merchantbots/mb-ai/releases/latest/download/mb-ai.tgz
```
> Windows: if `mb-ai` is "not recognized" right after install, open a **new terminal** (PATH refresh).

To pin a specific version, use the versioned asset URL, e.g.
`.../releases/download/v0.11.0/mb-ai-0.11.0.tgz`.

Verify everything: `mb-ai doctor`.

## Usage

```bash
mb-ai          # first run prompts you to log in, then launches claude
mb-ai doctor   # show the backend, auth status, and detected claude version
mb-ai profile  # print the full harness profile the backend returns (MCP servers, tools, flags, prompt)
```

By default mb-ai talks to production (`https://api.merchantbots.com`). Your token is stored in the
OS keychain (Windows Credential Manager, macOS Keychain, or Linux Secret Service), namespaced per
backend. If the keychain is unavailable or restricted, mb-ai warns and still runs the session — set
`MB_AI_TOKEN` (see Advanced) to skip it entirely.

## HubSpot (required)

mb-ai acts in HubSpot **as you**, so sign in once per laptop before using mb-ai. The sign-in is
stored in that machine's keychain, so HubSpot actions are attributable to you — not to a shared
Claude account. **Until you do this, mb-ai returns only these setup steps for any request.**

mb-ai gives you the full setup command when you first need HubSpot, with the **client secret
filled in from the backend** — the secret is never stored in this public repo. It looks like
this (mb-ai substitutes the real secret for `$SECRET`):

```bash
MCP_CLIENT_SECRET=$SECRET \
claude mcp add --transport http --scope user \
  --client-id 236ce35e-bde2-4ac3-a625-85be070e851b --client-secret \
  --callback-port 8765 hubspot https://mcp.hubspot.com
claude mcp login hubspot
```

- Run the command **mb-ai gives you** (it carries the real secret) — not the `$SECRET` placeholder above.
- `claude mcp login` opens a browser to **sign in to HubSpot** as yourself.

One-time per machine: the sign-in persists across restarts (re-run only if it's revoked or you
reinstall; repeat on each machine you use).

## Updating

Re-run the install to pull the latest release:

```bash
npm i -g https://github.com/merchantbots/mb-ai/releases/latest/download/mb-ai.tgz
```

If the backend requires a newer launcher than you have, mb-ai refuses to run and prints this
same command.

## Advanced

- **Point at a different backend** (e.g. local dev):
  ```bash
  mb-ai --backend-url http://localhost:8000      # one run (any shell)
  export MB_AI_BACKEND_URL=http://localhost:8000 # bash/zsh: whole session
  ```
  ```powershell
  $env:MB_AI_BACKEND_URL="http://localhost:8000" # PowerShell: whole session
  ```
- **Headless / CI / restricted keychain** — supply a token via the environment to skip the prompt:
  ```bash
  MB_AI_TOKEN=<jwt> mb-ai                         # bash/zsh
  ```
  ```powershell
  $env:MB_AI_TOKEN="<jwt>"; mb-ai                 # PowerShell
  ```
- `mb-ai logout` clears the stored token for the current backend.

## Development

See [CLAUDE.md](./CLAUDE.md) for internals, layout, and gotchas.
