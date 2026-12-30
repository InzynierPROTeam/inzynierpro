# Content editing, verification and publication

Editors maintain written questions, oral questions, knowledge checks, their references and their path assignments in admin. This builds on immutable revisions (ADR-0003), verification evidence (ADR-0007) and rich content (ADR-0019).

## Drafts

A draft is an unpublished revision and may be edited. A question has at most one open draft; a new question is a new identity with a first draft. Drafts are saved explicitly, with no autosave, and a save based on an outdated version is rejected as a conflict, so editors never overwrite each other silently. A draft records its author and its origin: manual, a question candidate (ADR-0018) or an MCP proposal. A discarded draft disappears, and a question that was never published disappears with its last draft. Published and withdrawn questions are never deleted, because learning history points at their revisions.

## Three steps

Editing (`content.edit`), verification (`content.verify`) and publication (`content.publish`) are separate grants that one person may hold (ADR-0028). Verification records, for each essential reference, the edition it was checked against, with author and reasoning, by a person in admin or by an AI client with a quote the server checks (ADR-0039); practical questions without a legal basis may be verified by expert judgement with reasoning alone. Any change to a draft after verification clears the verification, because evidence belongs to specific content. Publication requires valid content, which for a written question includes a non-empty explanation, and every essential reference verified against the current edition of its document. Once an edition is replaced, a draft checked against it is verified again before publication; expert judgement rests on no edition and is unaffected.

The publisher chooses the change kind; the first revision is `initial`, and the first publication after a withdrawal of the current revision is always substantive. A comparison with the previous revision is shown, and changing the correct answer suggests "substantive" without deciding it. The effects of each kind follow ADR-0003 and ADR-0021. A substantive oral revision disables its knowledge checks until editors approve them again; approval creates a new knowledge check revision bound to the new oral revision, and an unchanged check is approved with one action that copies its content.

Withdrawal needs `content.publish` and a reason, covers any published revision of a written question, an oral question or a knowledge check and applies at once (ADR-0003). Withdrawing the current revision reaches material update notices and takes the question out of new sessions until a fixed draft is published.

## Structure outside revisions

Path assignment, the position of an oral question in its category and the regional links of oral questions are not content, so changing them creates no revision. Such changes are recorded in the question's history and the staff activity log. Document or category membership bounds eligible paths. For candidates prefer eligible recommendations and require editorial assessment when none remain. Record reasons for overrides and verify the resulting assignments (ADR-0039). Removing a question from a path keeps learning history.

## Editor and images

The rich content editor is built on Tiptap in `packages/ui`, next to the renderer, and supports exactly the schema version of `@inzpro/rich-content`; pasted content is reduced to supported elements. The preview uses the platform renderer. Images go straight from the browser to R2 through a short-lived signed upload URL issued after checking `content.edit`. The API then confirms the file, reads its type, dimensions and size and only then records the asset. PNG, JPEG and WebP up to 5 MB are accepted. A worker job removes unconfirmed uploads after 24 hours.
