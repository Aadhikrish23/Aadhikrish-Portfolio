# AI access (MCP)

The backend exposes an MCP server at `<API address>/mcp`, so an assistant can edit the portfolio.

## Connect

1. Admin panel, "AI access": create a key (shown once).
2. Claude Code: run the command shown under the key.
3. Other MCP clients: streamable HTTP at the same address, header `Authorization: Bearer <key>`.
4. Claude Desktop (bridge, in `claude_desktop_config.json`):

```json
{ "mcpServers": { "portfolio": { "command": "npx",
  "args": ["mcp-remote", "<API address>/mcp", "--header", "Authorization: Bearer <key>"] } } }
```

Claude web and phone connectors expect OAuth, which is not built.

## What it can do

Read everything; add, edit and reorder projects (including status); edit site text; add and edit
skills; draft, edit and publish blog posts; list and undo its own changes. It cannot delete.

Writes only preview until called with `confirm: true`. This relies on the assistant asking you
first; the server cannot check that. Every saved change is listed in the admin panel with Undo.

Images are taken from a public https address (for example a screenshot committed to a repository).
