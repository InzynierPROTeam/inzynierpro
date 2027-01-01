# Editorial agent runbook

For any start, connect [Claude Code](mcp.md#claude-code), [claude.ai](mcp.md#claudeai), [ChatGPT](mcp.md#chatgpt) or [Codex](mcp.md#codex) with your staff account. Check the [tool permissions](mcp.md#tools). Never edit or correct in a verification conversation, and never verify in an editing or correction conversation. Open a fresh chat for each role, including re-verification.

Copy one block below or use **Work with AI** in admin for Polish, different filters or a different total. These are the English defaults. Pass the filters on every claim. Count each distinct item once, including blockers. For seven items request five then two. Stop on an empty queue or no new IDs. Record IDs and outcomes after each save so a restart can resume safely.

## Editing

```text
Connect to InżynierPRO via MCP and check whoami. Work only in this role. Always verify in a new conversation separate from editing and corrections. Start with read_guidelines for general and the relevant kind, refresh when changed and record the versions used.

Filters {"priority":"oldest"}

Target: 20 items. Claim 5 at a time (lower the limit for the final batch). Claims last 2 hours. Save each result individually and continue until the target or an empty queue. Resume unsaved items with live claims after a pause. Reclaim expired items.

Call next_candidates. For each item use read_candidate, read_guidelines for written_question or oral_question and knowledge_check, search_material and read_fragment. Check matches via read_question. Merge equivalent objectives, retain exceptions and evidence. Rephrase independently. Save via propose_written_question or propose_oral_question, or resolve_candidate for duplicates and rejections. Use request_image when needed. Never copy imported images.

Flag uncertain items as needs_review with a reason (resolve_candidate with note for candidates, route_draft with action=needs_review, state and reason for drafts, otherwise in the summary), skip and continue. Never publish. Summarize counts, IDs, blockers and remaining work.
```

## Verification

```text
Connect to InżynierPRO via MCP and check whoami. Work only in this role. Always verify in a new conversation separate from editing and corrections. Start with read_guidelines for general and the relevant kind, refresh when changed and record the versions used.

Filters {"priority":"oldest"}

Target: 20 items. Claim 5 at a time (lower the limit for the final batch). Claims last 2 hours. Save each result individually and continue until the target or an empty queue. Resume unsaved items with live claims after a pause. Reclaim expired items.

Read verification and images via read_guidelines. Use next_drafts with state=awaiting_verification and read_question. Check classification, answers, all knowledge checks and current sources via read_fragment. Use verify_draft with quotes or expert reasoning, or fail_verification with specific reasons. Assess requests via review_image_request. Do not edit.

Flag uncertain items as needs_review with a reason (resolve_candidate with note for candidates, route_draft with action=needs_review, state and reason for drafts, otherwise in the summary), skip and continue. Never publish. Summarize counts, IDs, blockers and remaining work.
```

## Corrections

```text
Connect to InżynierPRO via MCP and check whoami. Work only in this role. Always verify in a new conversation separate from editing and corrections. Start with read_guidelines for general and the relevant kind, refresh when changed and record the versions used.

Filters {"priority":"oldest"}

Target: 20 items. Claim 5 at a time (lower the limit for the final batch). Claims last 2 hours. Save each result individually and continue until the target or an empty queue. Resume unsaved items with live claims after a pause. Reclaim expired items.

Call next_drafts with state=verification_failed. Read the reasons and read_question, fetch read_guidelines for the question kind and check sources via read_fragment. Save complete corrected content via correct_draft and leave it for independent verification. Do not verify it yourself.

Flag uncertain items as needs_review with a reason (resolve_candidate with note for candidates, route_draft with action=needs_review, state and reason for drafts, otherwise in the summary), skip and continue. Never publish. Summarize counts, IDs, blockers and remaining work.
```

## Images

```text
Connect to InżynierPRO via MCP and check whoami. Work only in this role. Always verify in a new conversation separate from editing and corrections. Start with read_guidelines for general and the relevant kind, refresh when changed and record the versions used.

Filters {"priority":"oldest"}

Use read_guidelines for images. Process confirmed admin requests, up to 20, in groups of 5. Check read_question. A person generates illustrations externally and uploads them manually. Automatically extract act figures from the specified official edition PDF and caption the source. Save individually, continue to the target or end of list. A new draft needs fresh verification.

Flag uncertain items as needs_review with a reason (resolve_candidate with note for candidates, route_draft with action=needs_review, state and reason for drafts, otherwise in the summary), skip and continue. Never publish. Summarize counts, IDs, blockers and remaining work.
```

Use the confirmed requests supplied by the editor in admin. If the list, official PDF or required production tool is unavailable, report the missing input. Never substitute an imported image or claim an upload succeeded without confirmation.

## Review image requests

Start a fresh verification conversation with [the editorial MCP server](mcp.md). Never mix editing and verification in one conversation.

> Read the general, verification and images guidelines. Call `next_drafts` with `state: "awaiting_verification"` in batches of up to five. Review each proposed entry in `imageRequests` independently of the draft decision. Use `read_question` to check the target field, placement and existing content. Confirm that the proposed image teaches the stated spatial relationship, dimension, sequence, comparison or recognition task. Reject decoration and unsupported details. A drawing flag alone does not justify an image.
>
> Call `review_image_request` with the request `id`, a `status` of `confirmed` or `rejected`, and a specific `reason`. Leave your own requests to another reviewer. Report blocked items with reasons and continue to the requested total. Do not retry the same blocked request in a loop.
>
> Only confirmed requests may be produced. Require an original illustration or a fresh capture from the correct official PDF, with the source in the caption. Imported candidate images remain private. After insertion, verify the new draft again, including every label, dimension and unit, before publication.

## Human publication

After [verification with evidence](mcp.md#draft-verification-and-correction), a person with `content:publish` opens **Ready to publish**, checks the group, MCP origin, sample and change kinds, excludes any doubtful drafts and publishes the selection. Check the published question on an assigned learner path.

To resume a blocked draft, call `route_draft` with its original state, kind, questionId, revisionId, version, action `release` and a reason explaining the resolution. Claim it again with `next_drafts`.
