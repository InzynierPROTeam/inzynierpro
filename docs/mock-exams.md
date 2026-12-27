# Mock exams

How written mock exams are configured and started, and how an attempt and its questions are read. The decisions are in [ADR-0004](adr/0004-mock-exam-lifecycle.md) (lifecycle, blueprint and draw) and [ADR-0003](adr/0003-shared-revisions-publication-and-withdrawal.md) (revisions and withdrawal). This document covers what is implemented so far: blueprints, the preview, starting an attempt, reading it, draft answers with flags, the clock and timeout, explicit pause, finishing and result history. Endpoints sit under `/mock-exams/paths/:qualificationPathId` and require written access on the assignment (`PathAccessDenied`, 403, otherwise).

## Blueprints

The `mock-exams` API module owns ExamBlueprints. A blueprint has a stable identity and immutable versions. A version holds `duration_minutes`, `pass_threshold` (a count of correct answers) and ordered sections, each with a name, a question count and the documents it draws from. Database triggers refuse any update or delete of a version, its sections or their documents.

- `ExamBlueprintPublication.publishVersion` creates the blueprint identity when needed and stores the next version under a lock on the blueprint. `assign` assigns a path, replacing its earlier blueprint, so a path has at most one.
- Both validate before writing (`InvalidExamBlueprint`): at least one section, every section drawing a positive count from at least one document, a threshold from 1 to the total question count, no document in two sections of one version, and every document on every assigned path. A question belongs to one document, so sections never share a question; a document may still serve different sections in different blueprints. Assigning checks the latest version against the new path.
- Staff with `sources:manage` manage them under `/admin/mock-exam-blueprints`: publishing a new blueprint or a next version and assigning a path go through this service, and each write is recorded in the activity log. A refusal returns `exam_blueprint_refused` with its reason. `GET /:blueprintId/paths/:pathId/preview` returns, for the latest version, why it cannot be assigned to the path (`violation`, or `null`) and the available questions per section. `GET /` pages the blueprints, oldest first, `GET /:blueprintId` reads one and `GET /options` returns the paths and documents a blueprint can be built from. A blueprint has no name; the admin lists it by its sections and paths. Blueprints never change on their own. The seed and test fixtures call the service inside a transaction of their own.

## Preview

`GET /preview` returns the latest version assigned to the path (`blueprint`, or `null`), its total `questionCount` and, per section, the `availableQuestionCount`: the path's published, non-withdrawn written questions in the section's documents. `unavailableReason` is `no-blueprint` without a blueprint, `too-few-questions` when any section has fewer available questions than it draws, and otherwise `null`. `unfinishedAttempt` is the learner's in-progress or paused attempt on the path.

## Starting an attempt

`POST /attempts` first finishes an expired attempt in a transaction of its own, so a refused start still leaves that exam finished. It then runs under the account lock, and when the unfinished attempt ran out while it waited for that lock, it finishes it the same way and starts again. It returns the unfinished attempt when one exists; a partial unique index keeps at most one per learner and path. Otherwise it draws a new attempt from the latest version:

- Each section takes its required count at random (`Random.shuffle`) from its eligible questions. The combined draw is then shuffled across all sections before question positions are stored. Sections share no document, so no question is drawn twice and the preview's per-section counts decide exactly whether a draw succeeds. There is no weighting by SRS or history.
- When a section has too few eligible questions left, start is refused with `MockExamUnavailable` (409) and the `reason` the preview reports. A path without a blueprint is refused the same way with `no-blueprint`.
- The attempt stores the blueprint version, `started_at` in backend time, the drawn questions in order with their section and current revision, and each question's shuffled option order. A newer version never changes a started attempt.

## Reading an attempt

Like study sessions, an attempt is read separately from its questions, one question per request:

- `GET /attempts/:attemptId` returns the status, start time, `deadline`, the backend's `serverTime`, `endReason`, `questionCount`, the version's duration, threshold and sections, and `questions`: each position with `isAnswered` and `isFlagged`, for the navigator.
- `GET /attempts/:attemptId/questions/:position` returns one question: its section, pinned body, options in the stored order, `isWithdrawn`, and the draft state `selectedAnswerId`, `isFlagged` and `version`. It never contains correctness, explanations or notes.

Another account's attempt, one on another path, or a position outside the attempt reads as `null`.

## Clock and timeout

The backend owns time. The deadline is `started_at` plus the version's duration plus the attempt's total pause time. Closing the app or losing the connection never stops the clock.

- An attempt in progress and past its deadline is finished from the last saved answers with end reason `time-expired`, `finished_at` at the deadline and the full duration as active time. Every read of it does that first, in a transaction of its own: the attempt, question, review and history reads and the preview. So an expired attempt is never offered for resuming, and starting draws a new one.
- A write that meets an expired attempt finishes it and is refused with `MockExamAttemptNotInProgress` (409): answers, flags, pausing, resuming, abandoning and retrying. A finish request succeeds and stores `time-expired` instead of `submitted`.
- Starting an attempt offers a job on the `mock-exam-attempt-deadlines` queue, delayed until the deadline, with only the attempt, learner and path IDs and the deadline it was scheduled for. The worker finishes the attempt if it is still in progress and due. A job that finds the attempt missing, finished, paused or with a later deadline does nothing; one delivered before the deadline fails and is retried.
- All finishing paths lock the account, then the attempt row, and check its status, so concurrent lazy, explicit and worker finishing store one result.
- The result keeps the badges the exam earned (`granted_badges`), and the attempt and history return them as `badges`, whichever path finished it.

## Pause

`POST /attempts/:attemptId/pause` and `POST /attempts/:attemptId/resume` return the attempt. Like finishing and abandoning, they refuse another account's or a missing attempt with `MockExamAttemptNotFound` (404). Pausing is unlimited.

- An attempt in progress before its deadline becomes `paused` and records a pause starting now. Pausing a paused attempt returns it unchanged. Any other attempt is refused with `MockExamAttemptNotInProgress` (409).
- Resuming ends the open pause now, sets the attempt back in progress and offers a deadline job for the new deadline. Resuming an attempt in progress returns it unchanged; a finished or abandoned one is refused with `MockExamAttemptNotInProgress`.
- Total pause time includes the open pause up to backend time, so while paused the deadline moves with `serverTime` and the remaining time stays fixed. A paused attempt never expires, and the deadline job scheduled before the pause skips it; after resuming it skips because the deadline moved.
- While paused, a question read and answer or flag writes are refused with `MockExamAttemptPaused` (409). The attempt read still returns the navigator states, which carry no question content. Finishing a paused attempt is allowed: the open pause ends at the finish time.
- Finishing stores the pause count and the whole seconds of total pause time with the result. Active time is the time from start to finish less every pause.

## Draft answers and flags

Each attempt question holds an optional selected option with the time it was given, a "come back later" flag and the version of the answer, which starts at 1. An answer can be selected and changed to another option any number of times, but not cleared: once a question is answered it stays answered.

- `PUT /attempts/:attemptId/questions/:position/answer` with `answerId` and `expectedVersion` selects an option; `PUT .../flag` with `isFlagged` sets the flag. Both return the question.
- A write locks the attempt row. Selecting the option already selected succeeds without a new version, so a retry is safe. Otherwise a stale `expectedVersion` is refused with `AttemptQuestionConflict` (409) carrying the current question, and nothing is overwritten. A matching write increments the version. A flag neither checks nor changes the version.
- Writes are refused with `AttemptQuestionNotFound` (404) for another account's attempt or a missing position, `MockExamAttemptNotInProgress` (409) unless the attempt is in progress, `AttemptQuestionWithdrawn` (409) for an answer to a withdrawn question and `InvalidAttemptAnswer` (422) for an option outside the question. A withdrawn question can still be flagged.
- Draft answers are not study attempts: they create no learning events and never reach coverage, reviews or statistics.

## Finishing and review

`POST /attempts/:attemptId/finish` authorizes the owner, locks the attempt and stores the submitted result, the review evidence, XP, streak and statistics in one transaction. Repeating it returns the stored result. An answer counts at the time it was given ([ADR-0005](adr/0005-srs-evidence-and-written-oral-separation.md)). Unanswered questions count as wrong, and the threshold is inclusive. A withdrawn question makes the result incomplete (`passed: null`). Withdrawn questions are excluded from correct, incorrect and unanswered counts, the percentage denominator, which the result returns as `scored`, and each result section's `questionCount`; the attempt and blueprint retain their original question counts. A section with no valid questions keeps a zero count. If all questions are withdrawn, the result has zero counts and zero percent, with no pass/fail. The stored total and section scores remain stable after later content changes. Active time is measured by the backend from the start to the finish time, less pause time, and the result keeps the pause count and total pause time. `endReason` is `submitted` or `time-expired`.

`GET /attempts/:attemptId/review` returns a cursor page in attempt order, with the pinned question revision, stored option order, selected and correct answers, resolved rich explanation, current favourite mark and personal note. Unfinished, missing and foreign attempts return an empty page. Notes and favourites reuse the written-study actions and remain shared across paths. `GET /history` returns the owner's finished attempts on the path, newest first, with a date, status and saved result; unfinished and abandoned attempts are left out. `GET /latest-attempt` returns the owner's newest attempt on the path in the same shape as `GET /attempts/:attemptId`, including its deadline and server time, or `null` before the first attempt; like the other reads it first finishes an expired unfinished attempt. Both collections accept `cursor` and `limit`.

The stable owner-only summary URL is `/pisemny/egzamin/podejscie/$attemptId/podsumowanie`. Its result card uses the learning summary animation and displays pass/fail or incomplete, counts, solving time, pauses and section scores. Question cards below show the selected answer, the correct answer after a mistake or omission, the explanation and note, with favourite and note-editing actions. The exam panel shows the last attempt from `GET /latest-attempt`, with a running or paused timer for an unfinished one, and links to its result or unfinished questions, then cursor-paginated history of finished attempts, each linking to its summary. Starting a new exam first opens `/pisemny/egzamin/start`, which shows the blueprint preview. Every infinite list loads its next cursor page when its sentinel enters the viewport; only failed page loads offer an explicit retry. Finishing requires confirmation showing unanswered and flagged counts.

## Abandoning

`POST /attempts/:attemptId/abandon` authorizes the owner and serializes with draft writes, finishing and starting another attempt. It abandons an unfinished attempt, including a paused one, closes an open pause and records its end time, with its pause count and duration available independently of the result, without a score or learning evidence. Repeating abandonment returns the stored attempt; a finished attempt refuses abandonment. If the running attempt has already expired, it is finished from the saved answers and abandonment is refused. Abandoned attempts are left out of history, and no longer block starting another exam.

“Porzuć egzamin” opens a confirmation explaining that the attempt will have no result or effect on reviews. Confirming stores the returned attempt, marks the path queries stale and returns to the exam panel. Opening an abandoned attempt's question URL also returns to that panel.

## Storage

- `exam_blueprints`, `exam_blueprint_versions`, `exam_blueprint_sections` and `exam_blueprint_section_documents`: identities and immutable versions.
- `exam_blueprint_paths`: one row per path with its blueprint.
- `mock_exam_attempts`: learner, path, blueprint version, `status` (`in-progress`, `paused`, `finished`, `abandoned`) and `started_at`, with the immutable result (including `pause_count` and `pause_seconds`), finish time, `end_reason` and `granted_badges`. `mock_exam_attempt_section_results` stores the section scores.
- `mock_exam_attempt_pauses`: one row per pause with `paused_at` and `ended_at`, which stays empty while the pause is open; a partial unique index allows one open pause per attempt.
- `mock_exam_attempt_questions` and `mock_exam_attempt_answer_options`: references to revisions and answer IDs in attempt order, never content copies. A question row also holds the draft `selected_answer_id`, which must be one of its stored options, `answered_at`, `is_flagged` and `version`.

## Client

- `/pisemny/egzamin/start` shows the preview: duration, question count, pass threshold and sections with their documents, the unavailable reason, and a start or resume button. Starting stores the attempt in its query, marks preview/history stale without refetching them and replaces the history entry with the attempt's first question.
- `/pisemny/egzamin/podejscie/$attemptId/$questionNumber` shows the question with its section, an answer form and an icon toggle to come back later; its header and numbered navigation read the attempt, and the previous and next links preload their questions. The navigator marks answered and flagged questions.
- The attempt header counts down from `deadline` minus `serverTime`, measured from when the attempt was read, so the device clock's offset does not matter; each refetch restarts it from the server's values. At zero it refetches the attempt, which finishes it on the backend. Whenever the question page's attempt reads as finished, whether by timeout, the worker, another device or "Zakończ egzamin", the page marks the panel and review stale and replaces itself with the summary. The summary notes that time ran out.
- "Wstrzymaj egzamin" beside the countdown pauses the attempt and stores the returned attempt. While paused, the header shows the fixed remaining time, the question card is replaced with "Egzamin wstrzymany" and "Wznów egzamin", and the navigator is hidden. The route loader preloads the question only when the attempt is not paused. A write refused because another device paused the attempt refetches only the attempt, which switches the page to the paused screen.
- "Zapisz odpowiedź" sends the selected option with the version the question was read at and moves to the next question at once, without waiting for the response. On an answered question the form offers "Następne pytanie" until another option is selected. A write optimistically updates the question and navigator. Its response caches the saved question; after success or failure, the current question and attempt are refetched to reconcile their state. Other question caches stay fresh, so next/previous render preloads are reused when navigating.
- The "Egzamin" tile on the study page, for learners with written access, links to the exam page and reads no exam data.
- Route loaders preload the panel's latest attempt and history, the preview, the current attempt/question and the summary/review with exactly the options their views consume. Next/previous links preload their questions on render.
- Draft queries sit under `mockExamKeys.path(userId, pathId)` and `mockExamKeys.attempt(userId, pathId, attemptId)`. Finished review questions sit under `mockExamKeys.reviewQuestions(userId)` so shared note/favourite writes can patch them without fetching result data.

## Seed

Technical path A has one demonstrative blueprint: "Prawo budowlane" and "Warunki techniczne", five questions each from their document, ten minutes and a threshold of 6/10. Each of its documents has eight written questions, so the draw really chooses. Other paths have no blueprint. The values are demonstrative, not a real exam configuration.
