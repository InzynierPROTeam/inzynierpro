---
name: implement
description: "Implement a piece of work based on a spec or set of tickets."
disable-model-invocation: true
---

Implement the work described by the user in the spec or tickets.

If the user passes a ticket reference, fetch it from the issue tracker and state its title before starting. If the reference is ambiguous, ask.

Call the Skill tool with "tdd" where possible, at pre-agreed seams.

During implementation, type-check the affected workspaces and run focused tests as described in AGENTS.md.

## Review before repeating a pattern

When several parts of a task will follow the same pattern, finish one representative behaviour first, through every layer that will repeat the pattern, UI included. Once its focused tests pass, start one independent reviewer with a fresh context before implementing the remaining parts. If delegation is unavailable, apply the same brief locally and disclose that in the handoff. For a one-off change, skip only this checkpoint.

Give the reviewer the acceptance criteria for that behaviour, the working-tree scope from [code-review](../code-review/SKILL.md), `CODING_STANDARDS.md` and the closest existing implementation. For UI work include `docs/frontend.md` and the matching platform example. Ask for findings only, with file locations and concrete corrections. Focus on contract shape, ownership, reuse and differences from the reference that would spread if copied. Leave the remaining scope for final review.

Verify the findings, fix confirmed issues and rerun the affected checks. Continue with the corrected pattern once the checks pass. This checkpoint needs no user approval.

## Final verification

Call the Skill tool with "code-review" for every implementation, including one-off changes and work reviewed at the earlier checkpoint. If the tool is unavailable, read and execute [code-review](../code-review/SKILL.md) directly. Supply the complete working-tree change for this task and the original request or ticket. Follow the review and recheck requirements in AGENTS.md before handoff.

For visible changes, verify the resulting pages at both widths specified in AGENTS.md. Run the relevant E2E scenarios for changed user flows. If a fix changes the behaviour or layout, repeat the affected verification before the final gate.

For the final `pnpm check`, save the full output to a temporary log and bring only its last 20 lines and the command's exit code into context. Preserve pnpm's exit code when printing the tail. On failure, identify the failed stage from the saved log, then run that component separately (for example `pnpm lint`, `pnpm type-check`, `pnpm test` or `pnpm build`) and inspect its relevant diagnostics. Narrow to the affected workspace or test file when useful. Fix the failure, verify that component, and rerun `pnpm check` before handing back completed changes.

Leave the implementation as uncommitted working-tree changes for the user to inspect in the editor. Report what changed and the checks performed, then incorporate the user's feedback.

Create commits, push branches, or open pull requests only when the user explicitly requests that action. Approval to implement or review changes is not approval to publish them.
