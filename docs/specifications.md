# Product context and specification map

GitHub Issues for InzynierPROTeam/inzynierpro own delivery scope and acceptance criteria. ADRs linked below own lasting product and architecture decisions. Issues refer to those decisions rather than maintaining independent architecture specifications. CODING_STANDARDS.md holds review judgement; mechanical rules live in Oxlint. When an agreed decision changes, update its owning ADR and adjust the issue scope if needed.

- [System specification](https://github.com/InzynierPROTeam/inzynierpro/issues/1)
- [Foundation specification](https://github.com/InzynierPROTeam/inzynierpro/issues/2)
- [Onboarding, assignments and preview](https://github.com/InzynierPROTeam/inzynierpro/issues/6)
- [Stage 2: platform learning](https://github.com/InzynierPROTeam/inzynierpro/issues/46)
- [Complete written study: rounds, FSRS reviews, favourites and notes](https://github.com/InzynierPROTeam/inzynierpro/issues/48)
- [Oral study and the post-session mini-quiz](https://github.com/InzynierPROTeam/inzynierpro/issues/56)
- [Written mock exams](https://github.com/InzynierPROTeam/inzynierpro/issues/74)
- [Daily plan, learning XP, rankings and path reset](https://github.com/InzynierPROTeam/inzynierpro/issues/83)
- [Stage 3: remaining user platform features](https://github.com/InzynierPROTeam/inzynierpro/issues/120)
- [Sources, the fragment viewer and file storage](https://github.com/InzynierPROTeam/inzynierpro/issues/121)
- [Document PDF packages](https://github.com/InzynierPROTeam/inzynierpro/issues/128)
- [My chamber: district chamber choice, contacts and the oral filter](https://github.com/InzynierPROTeam/inzynierpro/issues/132)
- [Qualification process guide and personal checklist](https://github.com/InzynierPROTeam/inzynierpro/issues/136)
- [Question reports, recalled exam questions and post-exam feedback](https://github.com/InzynierPROTeam/inzynierpro/issues/141)
- [Account deletion, notifications, sharing and saved-question lists](https://github.com/InzynierPROTeam/inzynierpro/issues/147)
- [Stage 4: admin and editorial MCP](https://github.com/InzynierPROTeam/inzynierpro/issues/194)
- [4.1 Admin foundation: roles and permissions, i18n and DataTable](https://github.com/InzynierPROTeam/inzynierpro/issues/195)
- [4.2 Work items and the submission queue](https://github.com/InzynierPROTeam/inzynierpro/issues/203)
- [4.3 Content editing, verification and publication](https://github.com/InzynierPROTeam/inzynierpro/issues/209)
- [4.4 Document editions built from ELI and their impact on questions](https://github.com/InzynierPROTeam/inzynierpro/issues/216)
- [4.5 Syllabi, path scope per session and mock exam blueprints](https://github.com/InzynierPROTeam/inzynierpro/issues/223)
- [4.6 Chambers, sessions and process dates in admin](https://github.com/InzynierPROTeam/inzynierpro/issues/230)
- [4.7 Editorial MCP](https://github.com/InzynierPROTeam/inzynierpro/issues/235)
- [Stage 5: candidates, agent-led editing and launch](https://github.com/InzynierPROTeam/inzynierpro/issues/366)
- [5.1 Question candidates and intake](https://github.com/InzynierPROTeam/inzynierpro/issues/367) · [Qualification catalogue](reference/qualification-catalogue.md)
- [5.2 Polish full-text search](https://github.com/InzynierPROTeam/inzynierpro/issues/374)
- [5.3 Agent-led editing, verification and batch publication](https://github.com/InzynierPROTeam/inzynierpro/issues/378)
- [5.4 Image requests, illustrations and act figures](https://github.com/InzynierPROTeam/inzynierpro/issues/385)
- [5.5 Session and syllabus proposals and catalogue readiness](https://github.com/InzynierPROTeam/inzynierpro/issues/389)
- [5.6 Public website, site content and contact](https://github.com/InzynierPROTeam/inzynierpro/issues/393)
- [5.7 Backups and restore tests](https://github.com/InzynierPROTeam/inzynierpro/issues/399)
- [5.8 Pilot and launch](https://github.com/InzynierPROTeam/inzynierpro/issues/403)
- [5.9 Learner search](https://github.com/InzynierPROTeam/inzynierpro/issues/409)
- [5.10 Content protection and publication evidence](https://github.com/InzynierPROTeam/inzynierpro/issues/463)
- [Stage 6: mobile](https://github.com/InzynierPROTeam/inzynierpro/issues/412)
- [6.1 Mobile foundation](https://github.com/InzynierPROTeam/inzynierpro/issues/413)
- [6.2 Native renderers for rich content and document units](https://github.com/InzynierPROTeam/inzynierpro/issues/420)
- [6.3 Mobile shell, account and start](https://github.com/InzynierPROTeam/inzynierpro/issues/423)
- [6.4 Mobile written study and mock exams](https://github.com/InzynierPROTeam/inzynierpro/issues/428)
- [6.5 Mobile oral study and the mini-quiz](https://github.com/InzynierPROTeam/inzynierpro/issues/432)
- [6.6 The rest of the platform on mobile](https://github.com/InzynierPROTeam/inzynierpro/issues/435)
- [6.7 Push notifications and app links](https://github.com/InzynierPROTeam/inzynierpro/issues/442)
- [6.8 Mobile release](https://github.com/InzynierPROTeam/inzynierpro/issues/446)

Before implementation read the applicable issue, glossary and ADRs. [frontend.md](frontend.md) describes how frontend applications guard routes and load data, [platform.md](platform.md) what the web platform adds, [written-study.md](written-study.md) how written study sessions work, [mock-exams.md](mock-exams.md) how mock exams are configured and started, and [background-jobs.md](background-jobs.md) how the worker runs durable jobs. Treat V1 at `../inzynier-pro` as read-only reference, not an implicit V2 specification or permission to access production data. Commit, push and PR rules are in [AGENTS.md](../AGENTS.md).

## Decision map

| ADR                                                                                                                     | System specification area        |
| ----------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| [0001-independent-v2-pilot](adr/0001-independent-v2-pilot.md)                                                           | Solution; D1, D17; Out of Scope  |
| [0002-study-session-lifecycle](adr/0002-study-session-lifecycle.md)                                                     | D2, D3, D6, D15                  |
| [0003-shared-revisions-publication-and-withdrawal](adr/0003-shared-revisions-publication-and-withdrawal.md)             | D2, D7                           |
| [0004-mock-exam-lifecycle](adr/0004-mock-exam-lifecycle.md)                                                             | D3, D6                           |
| [0005-srs-evidence-and-written-oral-separation](adr/0005-srs-evidence-and-written-oral-separation.md)                   | D5, D14                          |
| [0006-oral-study-and-knowledge-check-quiz](adr/0006-oral-study-and-knowledge-check-quiz.md)                             | D4, D5                           |
| [0007-reference-sources-syllabi-and-verification](adr/0007-reference-sources-syllabi-and-verification.md)               | D7, D8, D9                       |
| [0008-written-document-groups-and-oral-categories](adr/0008-written-document-groups-and-oral-categories.md)             | D2, D10                          |
| [0009-editorial-workflow-submissions-and-ai](adr/0009-editorial-workflow-submissions-and-ai.md)                         | D10, D11, D12, D16; Out of Scope |
| [0010-learning-gamification-and-study-day](adr/0010-learning-gamification-and-study-day.md)                             | D13                              |
| [0011-required-account-and-authentication](adr/0011-required-account-and-authentication.md)                             | D1                               |
| [0012-modular-monolith-and-data-ownership](adr/0012-modular-monolith-and-data-ownership.md)                             | D15, D16                         |
| [0013-effect-v4-and-postgresql-sql](adr/0013-effect-v4-and-postgresql-sql.md)                                           | D9, D15                          |
| [0014-shared-http-contracts-and-client](adr/0014-shared-http-contracts-and-client.md)                                   | D15                              |
| [0015-monorepo-structure-toolchain-and-verification](adr/0015-monorepo-structure-toolchain-and-verification.md)         | D15, D17; Testing Decisions      |
| [0016-client-frameworks-and-online-only](adr/0016-client-frameworks-and-online-only.md)                                 | D1, D15; stories 1, 65, 78       |
| [0017-hosting-infrastructure-and-deployment](adr/0017-hosting-infrastructure-and-deployment.md)                         | D9, D17                          |
| [0018-question-candidates-and-v1-import](adr/0018-question-candidates-and-v1-import.md)                                 | D17                              |
| [0019-versioned-rich-content](adr/0019-versioned-rich-content.md)                                                       | D9                               |
| [0020-client-side-document-packages](adr/0020-client-side-document-packages.md)                                         | D9                               |
| [0021-notifications-and-material-updates](adr/0021-notifications-and-material-updates.md)                               | D14                              |
| [0022-diagnostics-and-telemetry](adr/0022-diagnostics-and-telemetry.md)                                                 | D16, D17                         |
| [0023-account-deletion-and-retention](adr/0023-account-deletion-and-retention.md)                                       | D14                              |
| [0024-chamber-directory-and-qualification-process-guide](adr/0024-chamber-directory-and-qualification-process-guide.md) | D10                              |
| [0025-configured-paths-goals-and-access](adr/0025-configured-paths-goals-and-access.md)                                 | D1, D2, D13, D15; Foundation F4  |
| [0026-api-rate-limiting](adr/0026-api-rate-limiting.md)                                                                 | D1, D15, D17                     |
| [0027-schema-ownership-and-module-layers](adr/0027-schema-ownership-and-module-layers.md)                               | D15                              |
| [0028-admin-application-roles-and-staff-permissions](adr/0028-admin-application-roles-and-staff-permissions.md)         | D11, D12, D15                    |
| [0029-editorial-work-item-queue](adr/0029-editorial-work-item-queue.md)                                                 | D11                              |
| [0030-content-editing-verification-and-publication](adr/0030-content-editing-verification-and-publication.md)           | D7, D9                           |
| [0031-document-editions-built-from-eli-by-syllabus](adr/0031-document-editions-built-from-eli-by-syllabus.md)           | D8, D9                           |
| [0032-syllabi-and-path-scope-per-session](adr/0032-syllabi-and-path-scope-per-session.md)                               | D2, D8, D10                      |
| [0033-editorial-mcp-server](adr/0033-editorial-mcp-server.md)                                                           | D12                              |
| [0034-faithful-document-structure](adr/0034-faithful-document-structure.md)                                             | D8, D9                           |
| [0035-sql-through-typed-table-definitions](adr/0035-sql-through-typed-table-definitions.md)                             | D15                              |
| [0036-effect-service-composition](adr/0036-effect-service-composition.md)                                               | D15, D16                         |
| [0037-target-backend-architecture](adr/0037-target-backend-architecture.md)                                             | D15, D16                         |
| [0038-review-cards-use-the-current-rules](adr/0038-review-cards-use-the-current-rules.md)                               | D5                               |
| [0039-agent-led-editing-and-verification](adr/0039-agent-led-editing-and-verification.md)                               | D7, D11, D12                     |
| [0040-public-website](adr/0040-public-website.md)                                                                       | D11, D17; stories 1              |
| [0041-mobile-client](adr/0041-mobile-client.md)                                                                         | D1, D14, D15, D17                |
| [0042-content-protection](adr/0042-content-protection.md)                                                               | D7, D11, D12, D14, D16, D17      |

## Stage order

After Foundation, the platform is completed first on demonstrative technical seed data: platform learning (#46), then the remaining user features (sources, PDF packages, chamber directory, qualification guide, submitting reports). Admin and editorial MCP follow (#194), then question candidates from the [one-time v2 export](candidates.md) and direct intake developed and verified by AI clients through MCP, the public website and product launch (#366), then mobile (#412) and finally Community. Each feature extends the seed with its own data; the data model follows the ADRs from the start so the real catalogue needs no rebuild. The system specification lists the stages.

## Product scope notes

- The public website has a knowledge base about obtaining a licence alongside a blog, FAQ and contact details available without signing in. Contact about the app is separate from reporting errors in specific questions.
- Every application supports light, dark and system themes.
- A first-use tutorial is planned; its flow is designed with the interface.
- The platform home is guest-only. Public onboarding at `/zacznij` and authenticated onboarding at `/pierwsze-kroki` share one wizard; the latter uses the app shell. Authentication transfers the complete URL draft into that app route. A missing selected path sends dashboard/material visits to authenticated onboarding; profile remains accessible.

## Confirmed scope changes

The confirmed interview replaces simplified Foundation path selection with dependent onboarding, mandatory versioned exam goals, active/archived assignments, one-way exam-scope extension, profile integration and application authorization. ADR-0025 records the model; ADR-0012 records CQRS; ADR-0014 records combined private queries/client caching. Onboarding choices are public until configuration persistence; concrete catalogue endpoints use cursor pages, while client-local selection is resolved against the complete assignment list (at most five, including archived assignments), fetched with an ordinary query and ordered by assignment `updated_at` descending. All dates use one UTC codec. Daily planning, gamification and path reset are specified in #83 (stage 2, #46).

Update behavior in the appropriate GitHub specification and significant decisions in ADRs. This map is an entry point, not a duplicate system specification.

## Stage 7 backlog for review after the pilot

Revisit advanced learner filters, cross-category quick sessions, metadata badges, related questions, adaptive difficulty and importance, probability estimates and personalized exam planning. These ideas do not block launch. Stage 5 keeps existing learner filters and adds oral subcategory selection only.

## Content protection milestones

Stage 5.10 runs alongside the other specifications. Preserve evidence from first publication (#464–#465), protect learner text and illustrations (#466–#467) and start monitoring (#468). Pilot approval (#469) precedes invitations. The security dashboard and single-material comparisons (#470–#471) precede public cut-over. Mobile parity (#472) precedes store release. ADR-0042 records the post-launch investigation backlog and stage 7 options. External timestamping is outside scope.
