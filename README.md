# mb-ai

A thin launcher for the `claude` CLI (Claude Code). It logs you in to the MerchantBots backend,
fetches your harness profile (system prompt, MCP servers, allowed tools, flags), wires it all
into `claude`, and hands off. The backend controls behavior — you just run `mb-ai`.

## Prerequisites

- **Node.js ≥ 18.17**
- **Claude Code** on your PATH — `npm i -g @anthropic-ai/claude-code`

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

By default mb-ai talks to production (`https://api.merchantbots.com`). Your token is stored in
the OS keychain, namespaced per backend.

## HubSpot (required)

mb-ai acts in HubSpot **as you**, so sign in once per laptop before using mb-ai. The sign-in is
stored in that machine's keychain, so HubSpot actions are attributable to you — not to a shared
Claude account. **Until you do this, mb-ai returns only these setup steps for any request.**

```bash
claude mcp add --transport http --scope user \
  --client-id 236ce35e-bde2-4ac3-a625-85be070e851b --client-secret \
  --callback-port 8765 hubspot https://mcp.hubspot.com
claude mcp login hubspot
```

- The first command prompts for the **client secret** — get it from the team password manager.
- The second opens a browser to **sign in to HubSpot** as yourself.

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
  mb-ai --backend-url http://localhost:8000
  # or, for the whole shell session:
  export MB_AI_BACKEND_URL=http://localhost:8000
  ```
- **Headless / no keychain** — supply a token via the environment to skip the prompt:
  ```bash
  MB_AI_TOKEN=<jwt> mb-ai
  ```
- `mb-ai logout` clears the stored token for the current backend.

## Development

See [CLAUDE.md](./CLAUDE.md) for internals, layout, and gotchas.
