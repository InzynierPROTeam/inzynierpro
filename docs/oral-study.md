# Oral study

How oral material is stored, how the oral catalogue is read and how an oral study session runs from preview to summary. Favourites, private notes and the post-session mini-quiz complete [#56](https://github.com/InzynierPROTeam/inzynierpro/issues/56). The decisions are [ADR-0002](adr/0002-study-session-lifecycle.md) (session lifecycle and rounds), [ADR-0003](adr/0003-shared-revisions-publication-and-withdrawal.md) (revisions and withdrawal), [ADR-0005](adr/0005-srs-evidence-and-written-oral-separation.md) (separate oral tables), [ADR-0006](adr/0006-oral-study-and-knowledge-check-quiz.md) (oral study) and [ADR-0008](adr/0008-written-document-groups-and-oral-categories.md) (oral categories). Endpoints below sit under `/study/paths/:qualificationPathId/oral` and require oral access.

## Content model

The `learning-content` module owns the oral tables:

- `oral_question_categories`: the category name, shared by every path.
- `oral_questions`: the stable identity, its one primary category and its `category_position` in it, and the current revision.
- `oral_revisions`: the question `body` and the prepared `answer`, both [rich content](rich-content.md), with `change_kind` and `substantive_revision_id` as for written revisions.
- `path_oral_categories`: the categories on a path with their `position`, unique within the path, which orders the path's oral catalogue. Assigning a question to a path appends its category at the end when the category is not on the path yet.
- `path_oral_questions`: the per-question assignment to paths, naming the question's category, which must be on the path.

The `protect_published_oral_revision` trigger enforces ADR-0003: a draft may be edited, a published revision rejects every change and deletion except the one-time withdrawal (`withdrawn_at` and `withdrawal_reason`), which is final. Writes go through `LearningContentRepository` and reject an image whose asset is not stored.

## Catalogue

`GET /oral` returns a cursor page of the path's oral categories in the path's category order. A category is listed when it has at least one question assigned to the path whose current revision is published and not withdrawn; `availableQuestionCount` counts those questions and `completedQuestionCount` those covered in the learner's current oral round.

`GET /oral/categories/:categoryId` returns one such category with its counts, or `oral_category_not_found` when it is not available on the path.

`/ustny` mirrors `/pisemny`: tiles continuing the latest session and linking to the favourites and notes pages, then the categories with their counts and progress, each linking to its category page, and the empty state when the path has none. `/ustny/kategoria/$id` shows the category's summary with tiles for its regular session, its review and links to its favourites and notes.

## Oral rounds

Oral study moves through its own LearningRounds, stored per learner and path in `oral_learning_rounds` and `oral_question_coverage`, separate from written rounds. They follow the [written mechanism](written-study.md#learning-rounds):

- A question is covered in a round when a self-assessment in it covered a revision carrying the question's current substantive content. Any self-assessment covers, „Trudne” included.
- A round is complete when every published, non-withdrawn oral question of the path is covered in it. A withdrawn question leaves the round, a question added during it is uncovered, and a path without oral questions never completes one.
- The self-assessment that covers the last question stores the next round in its transaction, under the account lock, so concurrent self-assessments of the last two questions advance it once. When a withdrawal completes the stored round, reads already treat the next round as current, and the next self-assessment of a regular session grants the round's reward.
- A substantive oral revision makes the question uncovered in the current round; a cosmetic one does not.

## Preview and start

`GET /preview` picks a category:

- `categoryId` asks for that category.
- `fromCategoryId` continues oral study: the first category in the path's category order from that one, wrapping around, with questions uncovered in the current round. In a new round, before anything is covered in it, the category after it comes first.
- Neither: the first category with uncovered questions.

It returns the category with its counts and `settings`: 10 questions by default, or all of them when there are fewer; with more than 10 any count from 1 to all (ADR-0002). A session draws the category's questions uncovered in the current round first, then the covered ones, each group in catalogue order (`category_position`).

`POST /sessions` with `categoryId` and `questionCount` confirms the preview under the account lock. It revalidates access, the category and the count, then pins the current published revision of each drawn question.

- `OralSessionAlreadyStarted` (409, with the session ID and position): the category already has an unfinished session. A partial unique index keeps at most one per user, path and category.
- `StaleSessionPreview` (409): the count is no longer allowed or the drawn set changed.
- `OralCategoryNotFound` (404): the category has no studyable questions on the path.

## Reads

A read that finds nothing for the learner returns HTTP 200 with `null`.

| Endpoint                                  | Returns                                                                                                       |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `GET /latest-session[?categoryId=]`       | The most recently used oral session of the path or category, with its category, status and progress.          |
| `GET /sessions/:sessionId`                | Status and progress: `total`, `answered` (self-assessed), `skipped`, `percent` and `currentQuestion`.         |
| `GET /sessions/:sessionId/questions/:pos` | The pinned revision: `body` and `answer` as rich content, `isWithdrawn` and the stored `selfAssessment`.      |
| `GET /sessions/:sessionId/summary`        | An ended session with its count per self-assessment (`hard`, `medium`, `easy`).                               |
| `GET /sessions/:sessionId/results`        | A cursor page of positions, each with its self-assessment or withdrawal. Empty until the session ends.        |
| `GET /sessions/:sessionId/next-step`      | `continue-study` with the most recently used unfinished oral session, otherwise `start-study` with a preview. |

After a review, the next step offers remaining due questions in the same category, then the whole path. After regular study it offers a review once at least ten oral questions are due. Otherwise it continues the latest unfinished regular session, or starts regular study from the session's category as `fromCategoryId` does.

## Self-assessment

`POST .../questions/:pos/self-assessment` takes the revision the client showed and `selfAssessment` on a three-step difficulty scale: `hard` („Trudne”), `medium` („Średnie”) or `easy` („Łatwe”); see [ADR-0006](adr/0006-oral-study-and-knowledge-check-quiz.md). In one transaction under the account lock it checks access, ownership, session state, revision and withdrawal, then stores the self-assessment (`oral_study_self_assessments`), its learning event and FSRS state, coverage in the current round, the next round when this covers the last question, and the continue point: the first open question after this one, wrapping around.

- Repeating the stored value returns it, so a retry after a lost response is safe.
- A different value is refused with `OralSelfAssessmentAlreadySubmitted` (409) and never overwrites the first.
- A revision other than the pinned one is refused with `InvalidOralSelfAssessment` (422), an ended session with `StudySessionEnded` (409), and a withdrawn question with `SessionQuestionWithdrawn` (409).

Withdrawal, skipping and ending follow [written study](written-study.md#withdrawn-questions): a question withdrawn before its self-assessment is skipped, `POST /sessions/:sessionId/end` ends a session and ending it again changes nothing.

## Client

- `/ustny/start` shows the preview and keeps `kategoria`, `obecna-kategoria` and `liczba-pytan` in the search. For a category with an unfinished session it links to that session instead.
- `/ustny/sesja/$sessionId/$questionNumber` shows the question with its answer collapsed in an accordion, as in V1. Expanding or collapsing it is remembered in a cookie on this device, so it applies to the following questions and sessions and the server renders the same state. It is never stored on the account and never counts as assistance.
- „Oceń trudność pytania” explains the scale, and that harder questions return sooner in reviews, inline until the learner's first self-assessment on this device (also kept in a cookie); afterwards the explanation opens from the help button beside the heading, by click or tap. Tapping „Trudne”, „Średnie” or „Łatwe” saves the self-assessment and moves to the next open question, or ends the session and opens the summary once none is left. Returning to a self-assessed question shows its value read-only.
- `/ustny/sesja/$sessionId/podsumowanie` shows the count per self-assessment, the list of questions with their self-assessment and one next step.
- The oral tile on the Start screen continues the latest unfinished oral session, or after an ended one continues from its category.

Oral session reads sit in `studyKeys.oralSession(userId, pathId, sessionId)` and the oral catalogue, preview, latest session and next step in `studyKeys.oralProgress(userId, pathId)`. A self-assessment replaces the question and session reads with the response and refreshes the oral progress group.

## Seed

The technical seed has three oral categories with four questions each, assigned to every catalogue path except the technical path with the restricted scope, which keeps the empty state; the demo learner's path, the first technical path, has both parts. Answers use headings, lists and tables, and the question on the expiry of a building permit has a substantive second revision. Regional links report several questions in the Mazowiecka and Małopolska engineers' chambers and in the Mazowiecka and Śląska architects' chambers.

## SRS

Every accepted self-assessment records its raw value, session mode (`study`, `review`, `favourites`), revision, goal version and backend answer time in `oral_learning_events`. Regular sessions produce `study` and review sessions produce `review`; favourites will use the same evidence operation. The event, self-assessment, review state and round progress commit together under the account lock. Retrying an already stored self-assessment returns the original result without recording another event or applying FSRS again.

`oral_review_states` stores a card per user, path and oral question, separate from written cards. Both use the pinned `ts-fsrs` scheduler with default parameters, desired retention 0.9 and fuzz disabled; the oral interpretation is versioned as `oral-1/fsrs-7`, and rebuilding a card replays the answers to the question's current substantive content through the current mapping and scheduler ([ADR-0038](adr/0038-review-cards-use-the-current-rules.md)). This follows ADR-0005 rather than V1’s SM-2 scheduler, which has no oral self-assessment mapping.

„Trudne” maps to Again, „Średnie” to Hard and „Łatwe” to Good. Only the first self-assessment of current substantive content on a Europe/Warsaw day changes the card, except that a later „Trudne” still applies Again. Later successes remain in history without changing the schedule. Revealing the oral answer is never assistance.

A substantive revision makes the stored card obsolete on every path: reads treat it as a new card and the next current-content self-assessment starts from new. Cosmetic revisions keep the card and share its study-day history. A session pinned to replaced substantive content still records its self-assessments, but cannot update the new card or consume its first self-assessment of the day. The same substantive-revision identity uncovers the question in the current round. History is preserved.

## Oral reviews

`GET /review-preview[?categoryId=]` returns due questions for the whole path or one category. Due means `due_at <= now` for a question still assigned to the path with current published, non-withdrawn substantive content matching its oral review state. A self-assessment of the current substantive content on a Europe/Warsaw day makes the question unavailable to new reviews until at least the next local midnight, without changing the stored SRS due time. `nextDueAt` includes this availability boundary. This follows the written review queue and prevents repeated same-day reviews whose successful assessments cannot update SRS again. The queue orders eligible questions by due time, then question ID. It never fills a session with future or unseen questions.

The preview offers ten questions or the due count if smaller, and allows any count from one to the due count. With no due questions, `settings` is null and `nextDueAt` is the earliest future due time, or null if none exists. An unavailable category returns null.

`POST /review-sessions` accepts an optional `categoryId` and `questionCount`. Under the account lock it validates access, scope and current availability, pins current revisions, and refuses an unavailable count with `StaleSessionPreview`. `GET /review-session` returns the unfinished review for the exact scope. Sessions share `oral_study_sessions`, whose `kind` and nullable category distinguish regular study, category reviews and whole-path reviews. A unique index permits one unfinished session per account, path, kind and scope. Regular-study continuation excludes reviews.

Reviews reuse oral self-assessment, withdrawal, resume, ending and summary endpoints. Their answers record `review` learning events and update oral SRS under its existing study-day policy, without writing coverage or advancing the oral round.

The Start screen has a separate oral Reviews tile with due count or the next due time, or an action resuming its unfinished whole-path review. The review tile of an oral category page links to `/ustny/powtorka?kategoria=...`. The preview preserves the category and question count in the URL, resumes an existing review and shows the next due time when empty. Sessions and summaries use the existing oral routes; a whole-path session is labelled „Wszystkie kategorie”. Review queries live in `studyKeys.oralProgress`, so self-assessment refreshes their queue and continuation state.

## Favourites and private notes

Oral favourites and notes are separate from their written equivalents, keyed by account and stable oral question identity, and shared across paths. The question controls remain available before and after self-assessment, including questions opened from summary results.

The oral Favourites tile on Start resumes the unfinished whole-path favourites session. With no favourites it explains how to mark a question and creates no session. `GET /favorites-preview` and `GET /favorites-session` take an optional `categoryId`, and `POST /favorites-sessions` accepts one beside the count; a category outside the path reads as a null preview and refuses the start with `OralCategoryNotFound`. `/ustny/ulubione/start?kategoria=...` previews the currently published, non-withdrawn favourites of the path or one category. A favourites session draws them most recently marked first, also when asked for fewer than are marked (ADR-0002). A unique index permits one unfinished favourites session per account, path and scope, so `/ustny/ulubione` and `/ustny/kategoria/$id/ulubione` each show the tile of their scope above its list of favourites. `/ustny/notatki` and `/ustny/kategoria/$id/notatki` list notes as the written pages do. Sessions default to ten questions (all when fewer), allow a count within the available scope, and pin their questions and revisions at creation. Unmarking a question leaves that set intact. Self-assessments produce `favourites` learning events and update oral SRS without changing coverage. The summary returns to regular study.

Each oral question can have one private plain-text note of at most 2000 characters. Saving records the currently published revision; subsequent reads compare substantive revision identities with the current question, including when reading an older pinned session. Cosmetic revisions retain the note without a warning. A substantive revision displays the earlier-wording notice until the next edit. Clearing removes the note across paths. Reading or editing an oral note never records assistance or learning evidence. Note write failures retain only the technical error kind, so SQL parameters and note contents cannot reach telemetry.

Favourites and notes belong to the platform's `oralSession` feature, alongside its question screens, preview, actions and hooks. The interface follows V2's existing written favourites and notes components. V1's Sonner and question-meta dependencies are absent in V2, so the implementation uses V2's toast, typed oral endpoints and account-scoped cache groups.

## Mini-quiz

Knowledge checks belong to `learning-content`. `oral_knowledge_checks` keeps a check's identity and its oral question; `oral_knowledge_check_revisions` holds the `format` (`single_choice`, `true_false`, `multiple_choice`), the plain-text `prompt`, the rich-content `explanation` and the linked `oral_revision_id`; `oral_knowledge_check_options` holds the options with their correctness. Publishing a revision checks its options: single choice has three options with exactly one correct, true/false two options with exactly one correct and multiple choice four with at least one correct, so the format is recognisable at a glance. For true/false the editorial API accepts only the boolean `correctAnswer` and the server builds the options „Prawda” and „Fałsz”, in that order. Published revisions and their options are immutable.

The team edits checks on the oral question page and lists them across questions at `/tresci/pytania-sprawdzajace`, filtered by category, path, state, open work items and „to re-approve”. A check has at most one open draft. `content:edit` creates, saves and discards drafts; discarding the draft of a never published check removes the check. `content:publish` publishes a draft, bound to the oral revision the publisher saw, which must be the current published one.

A published, non-withdrawn check waits for re-approval once the current oral revision differs substantively from the one it is linked to. Re-approving it unchanged publishes a copy linked to the current oral revision; an edited check is re-approved by publishing its draft. Withdrawal takes a reason and is final for that revision: the check is offered again only after a new revision is published. A quiz already drawn keeps its checks, but a withdrawn one can no longer be answered (ADR-0003): it is marked `isWithdrawn`, answering it fails with `oral_quiz_check_withdrawn`, and it leaves `answerableCount`, against which the quiz is completed. Answers given earlier are kept.

A check is compatible with a session question when its current revision is published, not withdrawn, and its linked oral revision shares the substantive revision of the pinned, non-withdrawn session revision. A cosmetic oral revision keeps the check compatible; after a substantive one it is not offered until a revision linked to the new content is published.

| Endpoint                                                 | Behaviour                                                                                                                                                                                                                                                                                                                        |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /sessions/:sessionId/quiz`                          | `{ quiz, availableFormats }`: the quiz summary (`checkCount`, `answeredCount`, `isCompleted`), or the formats of compatible checks once the session has ended and no quiz exists. `null` for another learner's session.                                                                                                          |
| `POST /sessions/:sessionId/quiz`                         | Takes the client's `formats`. Under the account lock it returns the existing quiz, or draws a new one from an ended session. `OralQuizUnavailable` (409) when the session is unfinished or has no compatible checks; `OralQuizFormatUnsupported` (422) when the existing quiz contains an unlisted format, which keeps the quiz. |
| `GET /sessions/:sessionId/quiz/checks`                   | A cursor page of checks in quiz order: options in stored order and, once answered, `result` with the selected and correct options and the explanation. Empty without a quiz.                                                                                                                                                     |
| `POST /sessions/:sessionId/quiz/checks/:position/answer` | The answer („Sprawdź”); returns `{ check, quiz }`. Repeating the same answer returns it; a different one is `OralQuizCheckAlreadyAnswered` (409). An option outside the check, a repeated option or a count the format does not allow is `InvalidOralQuizSelection` (422).                                                       |

A session has at most one quiz (`oral_session_quizzes`). The draw shuffles the compatible checks in the requested formats and takes one per session question in turn, so different questions come first, up to `oralQuizCheckLimit` (5). Choice options are shuffled and stored in `oral_session_quiz_options`; true/false keeps its authored order. An answer is stored in `oral_session_quiz_answers` with its selected options in `oral_session_quiz_answer_options`. The selection before „Sprawdź” stays in the client; there are no drafts.

Multiple choice is binary: correct means every correct option and no wrong one. The quiz has no score; a skipped check stays unanswered, and the quiz is complete when every check is answered.

A wrong answer applies Again to the linked oral question's review state when the pinned revision still carries its current substantive content; the state is replayed from the learning events and the quiz answers of that content. A correct answer changes nothing. Self-assessments, coverage and rounds are never touched.

The quiz lives in the session summary. Before it starts, „Sprawdź swoją wiedzę” offers „Sprawdź wiedzę” when the web formats match. Starting draws the checks in place, without navigation, and lists them one below another, loading further pages with „Pokaż kolejne pytania”. Each check keeps its selection in the form until „Sprawdź”, then shows correctness, missed correct options, wrong selections and the explanation instead of the button. A check can be skipped and answered later; the summary keeps showing this view. The quiz and its checks sit in `studyKeys.oralSession(userId, pathId, sessionId)`; an answer replaces the quiz and the answered check in the loaded pages and refreshes the oral progress group.

The technical seed adds checks in all three formats to the first oral category, and a true/false check linked to the replaced wording of the building-permit expiry question, which is never offered.

## Regional links and the chamber filter

`oral_question_regional_links`, owned by `learning-content`, links an oral question to a district chamber where it was reported ([ADR-0008](adr/0008-written-document-groups-and-oral-categories.md)). Each link records its `source_kind`, `recollection` for an exam-taker's recollection or `official` for an official pool source, and `recorded_at`. A link never copies question content. A question may have several links, so it can be reported in many chambers and more than once in one chamber.

`GET /preview`, `POST /sessions`, `GET /review-preview` and `POST /review-sessions` accept `questionScope`: `path`, the default, covers every question on the path, while `reported_in_my_chamber` narrows to questions linked to the district chamber chosen on the learner's path assignment. Both previews echo `questionScope`, and their counts and settings apply to the narrowed set. A session preview chooses only categories with questions in the scope: a requested category without any previews as `null`, and starting it is `StaleSessionPreview`. A review preview of such a category shows it with no due questions, as without the filter.

Whatever the `questionScope`, both previews also return `reportedInMyChamberQuestionCount`: the questions of the previewed category, or the due questions of the review scope, that are reported in the learner's district chamber. It is `null` while the path assignment has no district chamber. The next step's start preview carries the same count.

- `DistrictChamberNotChosen` (409, `district_chamber_not_chosen`): `reported_in_my_chamber` was requested while the path assignment has no district chamber.

The filter only selects questions. Coverage, rounds, oral SRS and history stay shared for the path, and the next step always uses the whole path. A started session keeps its pinned set when the chamber changes or is cleared; the change affects new previews and sessions only. There are no parallel sessions per chamber: the unfinished session of a category or review scope blocks a new one in any question scope.

A session question and the question details return `myChamberSourceKinds`: the distinct source kinds of the question's links to the learner's current district chamber, `recollection` before `official`. Links to other chambers are never returned, and the list is empty without a chosen chamber. It follows the current chamber, so a started session shows the badges of a newly chosen chamber.

### Platform

The session and review previews show the "Tylko pytania zgłoszone w mojej izbie (N)" switch with the backend count and a standing reminder that other questions may appear on the exam. The switch is off by default and is remembered per path in a cookie, like the other oral preferences; it changes only the previews and sessions started afterwards. Without a district chamber the switch opens the district chamber chooser, and choosing a chamber there turns the filter on, so the platform never requests `reported_in_my_chamber` without a chamber. Session questions and the question details show "Zgłoszone w Twojej izbie" for a recollection link and "Z oficjalnej puli Twojej izby" for an official one.
