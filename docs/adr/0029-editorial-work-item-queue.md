# Editorial work item queue

## A domain-agnostic work item

A WorkItem is a unit of editorial work, owned by the `editorial-work` module. Its core knows nothing about the domain: title, description, status, priority, an optional assignee, typed history events and internal notes the author of a submission never sees. Editorial work will grow well beyond learner submissions (MCP proposals, edition changes, chamber data checks, import problems, quality signals, Community proposals), so the core never needs rebuilding for a new kind of work.

- **Kinds.** An extensible list of definitions in code. Each definition sets the default priority, the allowed target and source types, and what closing does. Stage 4 starts with `question_issue`, `recalled_questions`, `app_issue` and `task`, followed by `edition_review`, `reference_check` (ADR-0031) and `personal_data_check` (ADR-0023). A new kind is a new definition and an allowed value in a migration; the queue, list and details stay unchanged.
- **Targets.** Any number of links of a target type and ID: a question identity, a revision, a document edition, a chamber and so on. The module that owns a target provides its read-only preview in admin.
- **Sources.** Any number of links of a source type and ID: what caused the work. A source belongs to at most one work item.
- **History.** Typed events: status, priority, assignment, attached or detached source, merge, note, redaction. New event types arrive like new kinds, never as free JSON.
- **Access.** `work_items.handle` (ADR-0028) lets a person see the queue, assign, change status and priority and add notes. Acting on a target still needs that target's grant, such as `content.edit` for a question fix.

## Statuses and submissions

A work item is `open`, `in_progress`, `done`, `dismissed` or `merged`. A submission keeps its own status, which its author sees in "my submissions", but in admin it follows the work item instead of being set by hand: attached means `received`, `in_progress` means `in_review`, `done` means `resolved` and `dismissed` means `rejected`. One closure therefore answers every linked submission and sends the existing resolution notifications (ADR-0021), and statuses cannot drift apart. A single submission can still be detached and rejected on its own, and the shared reply can be overridden for one author. The item it was detached from still shows a detached submission, marked as such and read-only apart from redaction. It is not a source any more: it does not count towards the item's submissions, question list, fix eligibility or status changes, and it cannot be moved. Merging an item moves its detached submissions to the target with their restorable originals. The reply is written in Polish when closing: optional for `done`, where the author otherwise sees a standard status text, and required for `dismissed`. There are no reply templates or notifications to editors.

A closed work item can be reopened. Its submissions return to `in_review` without a notification, and closing it again notifies again.

## Why an item was closed

The history of an item records with each closing status why it was closed. Dismissing an item and closing a reference check by hand require a reason. It is the same text as the reply, so it is asked for once: it answers the attached submissions, if there are any, and stays in the history, also when there is no submission to answer. A reference check closed by a confirmation or a no-impact decision (ADR-0031) records that reasoning, as does one that closes on publication because its fragments were already decided. The automatic dismissal of an outdated check is no one's decision and carries no reason.

## Creating and combining work

Each submission creates or joins a work item in the transaction that stores it. An app report and a recalled set carry an ID chosen by the client, so sending one again returns the stored submission and creates no more work. A question report joins the open work item of the same question identity, not revision; a recalled question set and an app report always open a new one. A report about a question whose work item is closed opens a new item that links to the previous one. Editors may open a `task` with no submission.

Default priority is `low`, `normal`, `high` or `urgent` by rule: wrong answers and outdated legal bases are `high`, app ideas `low`, everything else `normal`. Priority never changes by itself; the list shows how many submissions a work item has. Editors may move a submission to another work item or merge two work items: the merged one closes as `merged` with a link to the target, its submissions move over and no reply is sent.

Each work item has one assignee or none, chosen among people with `work_items.handle`, with "take it" for oneself. Losing the grant keeps existing assignments but marks them for reassignment.

An edition review belongs to one ELI build and targets one edition. Publishing the edition from a review completes every open review of that edition. A new build that reuses a published edition starts with a completed review. Reviews cannot be merged, dismissed, closed manually or reopened.

## Personal data checks

A `personal_data_check` lists the submissions of a deleted account without becoming their work item: each stays where it was, and the check shows it read-only apart from redaction. Its submission count is the number listed. It has normal priority and no targets or sources, cannot be merged, and cannot be dismissed: marking it done confirms that no personal data remains, changes no submission status and sends nothing. It can be reopened.

## Fixes

A fix is a draft opened from a work item. An open or in-progress `question_issue`, `reference_check` or `task` can start one for a question it is about, through a target or an attached report, so a report merged or moved into a task still leads to a fix. Publishing the fix records the resolving revision on every open or in-progress work item about that question, not only on the item the draft was opened from. It closes none of them: closing stays manual.

An item keeps apart a fix started from it and a revision only recorded on it. Both count when an editor closes a reference check by hand: the editor, not the system, judges that the published revision settles the check, and states why. Only a fix started from a check keeps that check from being dismissed as outdated. A check with a recorded revision is therefore dismissed when its edition pair is analysed again, unless an editor has closed it first; either way that analysis opens a check for the new revision if it still cites a changed unit.

## Recalled questions

Each item of a recalled set gets an editorial assessment: a candidate for a new question, a duplicate of a chosen catalogue question, or unusable. An item assessed as a candidate becomes a question candidate (ADR-0018) with the exam's chamber and session and is developed like any other candidate. The original submission never changes.

## Redacting personal data

Any free text of a submission can be replaced with a redaction marker. This includes a detached submission, under the same permission, whatever the status of the item that shows it. The history records who redacted which field and when. The previous text moves to a closed table where people with `work_items.handle` can view and restore it for 30 days; a worker job then deletes it permanently. Keeping it longer would defeat the redaction (ADR-0023).

## Quality signals and exam feedback

Question quality signals (ADR-0009) and the admin view of post-exam feedback wait for real data after the pilot.
