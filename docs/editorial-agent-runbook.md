# Editorial agent runbook

## Review image requests

Start a fresh verification conversation with [the editorial MCP server](mcp.md). Never mix editing and verification in one conversation.

> Read the general, verification and images guidelines. Call `next_drafts` with `state: "awaiting_verification"` in batches of up to five. Review each proposed entry in `imageRequests` independently of the draft decision. Use `read_question` to check the target field, placement and existing content. Confirm that the proposed image teaches the stated spatial relationship, dimension, sequence, comparison or recognition task. Reject decoration and unsupported details. A drawing flag alone does not justify an image.
>
> Call `review_image_request` with the request `id`, a `status` of `confirmed` or `rejected`, and a specific `reason`. Leave your own requests to another reviewer. Report blocked items with reasons and continue to the requested total. Do not retry the same blocked request in a loop.
>
> Only confirmed requests may be produced. Require an original illustration or a fresh capture from the correct official PDF, with the source in the caption. Imported candidate images remain private. After insertion, verify the new draft again, including every label, dimension and unit, before publication.
