# mb-ai

A thin launcher for the `claude` CLI (Claude Code). It logs you in to the MerchantBots backend,
fetches your harness profile (system prompt, MCP servers, allowed tools, flags), wires it all
into `claude`, and hands off. The backend controls behavior — you just run `mb-ai`.

Runs on macOS, Linux, and **native Windows** (10 1809+ / Server 2019+ — no WSL required).

## Prerequisites

- **Node.js ≥ 18.17**
- **Claude Code** on your PATH:
  - macOS / Linux: `npm i -g @anthropic-ai/claude-code`
  - Windows: `irm https://claude.ai/install.ps1 | iex` (PowerShell), or `winget install Anthropic.ClaudeCode`

## Install

Install the global `mb-ai` command from the latest prebuilt release (no build step, no npm registry):

```bash
npm i -g https://github.com/merchantbots/mb-ai/releases/latest/download/mb-ai.tgz
```

To pin a specific version instead:

```bash
npm i -g https://github.com/merchantbots/mb-ai/releases/download/v0.1.0/mb-ai-0.1.0.tgz
```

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
