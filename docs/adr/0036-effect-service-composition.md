# Effect services and composition

A submission once acquired its intake implementation through an unrelated HTTP group. Other operations exposed private repositories in the Effect requirements of callers. Maintaining a second dependency list per handler group made both problems difficult to see.

## Ownership

Each application service declares its contract and implementation together in one `Context.Service` class. Its static `layer` captures the readers, repositories and other services. Effectful methods expose only the result and failures. Request data, timestamps and transaction state are resolved during the operation. Tests can replace either the service or its dependencies.

An external system has a port in `application/` and an adapter in `infrastructure/`. Readers and repositories follow the same split. The adapter exports `layer`. This keeps database, storage and authentication dependencies outside the application. Queue classes define their own static layer in `*.queue.ts`. Jobs connect durable delivery to application operations.

Commands own transaction scope, including the order of locks and writes. Shared transaction scopes are explicit in `*.transaction.ts`. Reusable operations inside those transactions belong to services. Queries, policies and projections have no write access.

The `submission-processing` module coordinates submission receipt and work item intake. The three submission commands write through `SubmissionReceiptService` and `WorkItemIntakeService` in one transaction. Work item commands call `SubmissionStatusService` inside their own transaction. This preserves the dependency direction from work items to submissions.

## Wiring

Each module registers local implementations once in `layers.ts`. The API composition root in `src/layers.ts` supplies dependencies in order. Adapters support services, services support workflows, and exam completion uses the review and reward workflows. HTTP and worker share this graph. HTTP adds authentication adapters and signed asset addresses. The worker also consumes scheduled queues. Tests override a dependency before building its consumers.

The trade-off is that a new dependency between services can require a change to the order of composition. The compiler checks missing requirements. Oxlint enforces service shape and placement. Repository tests check registration and unique identifiers across files.
