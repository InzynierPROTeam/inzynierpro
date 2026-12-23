# Effect services and composition

A submission once acquired its intake implementation through an unrelated HTTP group. Other operations exposed private repositories in the Effect requirements of callers. Maintaining a second dependency list per handler group made both problems difficult to see.

This describes the modules listed in `legacyModules` in the [architecture policy](../../packages/tools/src/oxlint/architecture-policy.ts). A rewritten module follows [ADR-0037](0037-target-backend-architecture.md) and [docs/backend.md](../backend.md), where ports live in `application/ports/`.

## Ownership

An application service implemented in `application/` declares its contract and static `layer` together in one `Context.Service` class. Its layer captures the readers, repositories and other services. A method can preserve the requirements of an Effect supplied by its caller. Request data, timestamps and transaction state are resolved during the operation. Tests can replace either the service or its dependencies.

An external integration declares its `Context.Service` in `application/<Name>Service.ts` and exports its adapter `layer` from `infrastructure/<Driver><Name>Service.ts`. Readers and repositories follow the same split using their own names. This keeps database, storage and authentication dependencies outside the application. Queue classes define their own static layer in `*Queue.ts`. Jobs connect durable delivery to application operations.

Commands open transactions through `Transaction.run` from `packages/backend/src/database/Transaction.ts` and own the order of locks and writes. Services provide reusable operations that run inside the caller’s transaction. Other API entry points such as seeds use the same transaction service. Queries, policies and projections have no write access.

The `submission-processing` module coordinates submission receipt and work item intake. The three submission commands write through `SubmissionReceiptService` and `WorkItemIntakeService` in one transaction. Work item commands call `SubmissionStatusService` inside their own transaction. This preserves the dependency direction from work items to submissions.

## Wiring

Each module registers local implementations once in `layers.ts`. The API composition root in `src/layers.ts` supplies dependencies in order. Adapters support services, services support workflows, and exam completion uses the review and reward workflows. HTTP and worker share this graph. HTTP adds authentication adapters and signed asset addresses. The worker also consumes scheduled queues. Tests override a dependency before building its consumers.

The trade-off is that a new dependency between services can require a change to the order of composition. The compiler checks missing requirements. Oxlint enforces service shape and placement. Repository tests check registration and unique identifiers across files.
