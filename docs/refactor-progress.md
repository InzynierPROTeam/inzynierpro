# Backend refactor: open questions and follow-ups

What the architecture refactor left open, for the owner's review. Delete this file before the final merge to `dev`. The rules it introduced are in [architecture.md](architecture.md), [backend.md](backend.md), [CODING_STANDARDS.md](../CODING_STANDARDS.md) and the ADRs.

## Open product questions

Behaviour stays as it is until the owner decides.

- **`sources`:** whether the page count check of a consolidation should apply to the package list, and whether the addresses of a relocation are checked against the sections of the two editions.
- **`learning-content`:** the owner keeps today's behaviour until decided. Only the current revision of a written question or a knowledge check can be withdrawn, so an older published one cannot. A draft verified against an edition can be published after that edition was replaced. After a withdrawal, a cosmetic change publishes a revision that keeps the substantive revision of the withdrawn one. A reference of the `topic` kind can be marked essential. Publishing a question that fixes several work items resolves only the one it was opened from. A written question can be published without an explanation.
- **`editorial-work`:** the owner keeps today's behaviour until decided. The reason for dismissing a task without submissions, or for closing a reference check, is not stored. A report about a question whose item was merged into a task opens a new issue, and a task cannot start a fix. One recalled item can be developed into more than one question.
- **Streak bridges:** the owner keeps today's behaviour until decided. A bridge already spent is not returned when a late exam fills the missed day. A seven-day bridge is not granted when a late exam completes the seventh day after later days already counted.
- **`preparation`:** an unpublished checklist item is hidden and cannot be ticked, and its tick is not carried to the next checklist, so it is lost even if the item is published again.
- **Failed background jobs:** they are never deleted. How long to keep them is open, marked with a `TODO` where the worker configures cleanup.

## Follow-ups

- **Account deletion and sessions, waiting for the owner:** a sign-in that happens while the account is being deleted keeps its session if the server or Redis also fails before sessions are ended the second time. Two ways to close it: the worker gets Redis and the sign-in configuration and the cleanup job ends the sessions again (a deployment change), or every authenticated request checks the account in the database (one more query per request). Nothing changes until then.
- **Final pull request:** `dev` stays frozen until `refactor/architecture-vnext` is merged, and the owner reviews and merges that pull request. `dev` cannot require the full CI until that workflow is on it; add `full-ci` to its required checks for the final pull request.
- **Job queues:** choose for each queue whether the ID of a failed job can be offered again (`deduplicate`) and how many jobs run at once; every queue still runs one.
- **Study modules:** they can read `available_written_questions` and `available_oral_questions` in place of repeating their conditions.
- **Checklist content:** the seed gives each checklist item the source of its process stage and the catalogue check date. Content review should confirm both before #233 shows them.
