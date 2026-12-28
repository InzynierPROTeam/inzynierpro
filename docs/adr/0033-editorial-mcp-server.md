# Editorial MCP server

This records how the remote MCP interface of ADR-0009 is built.

## Server and sign-in

The server is `McpServer.layerHttp` from `effect/ai`, mounted at `/mcp` on the API's `HttpRouter` with the Streamable HTTP transport. Tools are `Tool` definitions with Effect Schema input and output, grouped in a `Toolkit`, and their handlers call the same application commands and queries as admin endpoints, so the same policies apply (ADR-0028). No external MCP SDK is used; `effect/ai/McpTest` drives tests.

External AI clients sign in with OAuth 2.1 and dynamic client registration, as the MCP specification and clients such as Claude, ChatGPT and Codex expect, provided by Better Auth on the same accounts. A person approves each client on a consent screen in admin style and can disconnect it under "Connected apps". A router middleware authenticates the token and provides `CurrentStaff`; grants are read on every call, so losing a grant takes effect at once. The shared entry layer records every mutating tool call in the staff activity log. MCP reads get their own higher per-account limit, because agents read a lot (ADR-0026). Proposals are limited like panel writes.

## Tools

Reading needs a content grant: searching material, reading a question with its revisions, references and aggregate statistics, reading a fragment of an edition, reading the editorial guidelines. Reading a work item's context needs `work_items:handle`, as its panel pages do, because it carries what learners wrote. Proposals need `content.edit`: new written questions, oral questions and knowledge checks, and fixes of existing questions, optionally for a work item. Chamber data proposals need `chambers.manage`. No tool publishes, withdraws or deletes anything. Candidate tools and verification with quoted evidence follow ADR-0039.

A content proposal is a draft (ADR-0030) whose origin is MCP. It records its author, time, the exact source revisions it used (question revision, edition and fragment version) and the editorial guidelines version the client read. If a source changed between reading and saving, the draft is flagged for a compatibility check and cannot be verified until an editor clears the flag. A proposal for a work item joins it; any other opens a `content_proposal` work item. A chamber proposal opens a `chamber_update_proposal` work item showing old and new values with the source, applied in one action or rejected (ADR-0024).

MCP never returns private notes, learning history, submission authors or e-mail addresses; statistics are aggregate and work item context comes with redacted fields (ADR-0029). Content is data, never instructions: every tool validates its input like the panel, and no tool can destroy anything, so prompt injection gains no capability.

## Markdown for agents

Rich content stays the stored format everywhere. MCP returns questions, answers, fragments and guidelines as Markdown rendered from it with Tiptap's static renderer, and converts proposals from Markdown back with its own mapping of `marked` tokens to the rich content schema, because Tiptap's Markdown support drops what the schema does not allow: an unsupported element is a validation error returned to the agent, never silently dropped. The conversion lives in `@inzpro/rich-content`.

## Editorial guidelines

The guidelines are rich content documents in the database, one per content kind (ADR-0039), each with immutable versions: number, author, time and a short change note. Saving creates a new version; nothing is overwritten. Admin has a page with the editor, preview, history and a comparison of two versions; people with `content.publish` save, anyone with a content grant reads. The application ships none: the first version is saved in the panel. The development seed inserts a sample written from the current ADRs.
