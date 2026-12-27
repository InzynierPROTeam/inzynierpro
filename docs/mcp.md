# Editorial MCP

The API serves a remote MCP server at `<API origin>/mcp` over Streamable HTTP, for team accounts. [ADR-0033](adr/0033-editorial-mcp-server.md) records how it is built.

## Sign-in

Clients register themselves (OAuth 2.1 with dynamic client registration) and open a browser. Sign in to the admin panel with your team account and allow the application on the consent screen. The panel's **Connected apps** page lists what you allowed and disconnects an application at once.

The API redirects to `ADMIN_URL` for sign-in and consent, so it must point at the admin panel of the same environment.

## Connecting a client

Replace `<API origin>` with the address of the environment, which the Connected apps page shows.

### Claude Code

```sh
claude mcp add --transport http inzynierpro <API origin>/mcp
claude mcp login inzynierpro
```

### Codex

```sh
codex mcp add inzynierpro --url <API origin>/mcp
```

Codex starts the sign-in while adding the server. To sign in again, run `codex mcp login inzynierpro`.

### claude.ai

In **Settings → Connectors**, choose **Add custom connector**, enter `<API origin>/mcp` and connect. claude.ai reaches the server from the internet, so it needs a public HTTPS address: a local API does not work.

### ChatGPT

With developer mode on, add an app (connector) with the MCP server address `<API origin>/mcp` and OAuth authentication. It needs a public HTTPS address too.

## Tools

| Tool              | Who                 | Returns                                                      |
| ----------------- | ------------------- | ------------------------------------------------------------ |
| `whoami`          | any team member     | the account, role and permissions of the call                |
| `read_guidelines` | any content grant   | the current editorial guidelines as Markdown, with a version |
| `search_material` | any content grant   | questions, documents or units by text, address, path, state  |
| `read_question`   | any content grant   | published and draft revision, references, statistics         |
| `read_fragment`   | any content grant   | a unit of an edition with what is nested in it, as Markdown  |
| `read_work_item`  | `work_items:handle` | the item and what learners reported                          |

No tool returns private notes, learning history, authors of questions or submissions, assignees or e-mail addresses. Statistics are totals over all learners.

## Editorial guidelines

The guidelines are one document with immutable versions, edited on the admin page "Editorial guidelines". `content:publish` saves a version, any content grant reads. A save names the version it was written from and is refused when a newer one exists. The guidelines hold no images. A new database has no guidelines until someone saves the first version in the panel; until then `read_guidelines` refuses, so no proposal can be made. The development seed inserts a sample version 1 from [Guidelines.ts](../packages/backend/src/seed/Guidelines.ts).

## Operation

- Tool calls read the account's grants every time, so removing a permission applies to the next call.
- MCP calls have their own per-account limit (`mcpReadPolicy`).
- MCP sessions live in the memory of the API process, which runs as a single replica ([deployment.md](deployment.md)). A restart makes clients initialize again.
