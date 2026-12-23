# Target backend architecture

The backend grew to 28 modules whose boundaries were only partly real. Modules imported each other's transport folders for error mapping, table definitions reached into module domains, HTTP and worker shared one application, and complex state changes were spread over commands, services and SQL. We rebuild it as a modular monolith with stricter boundaries, rather than splitting it into services or keeping the layout and adding rules.

One package, `packages/backend`, holds all backend code over one PostgreSQL database. Two thin applications run it: `apps/api` and `apps/worker`, each with its own image and lifecycle. The package is organized into business modules and into workflows for processes that no single module owns.

Each module has one public entry, `public.ts`. Everything else, transport included, is private, except `http/Shared*ResponseMapper.ts` files, which give other modules' HTTP handlers the one mapper of a wire shape they return. The permitted dependencies are an explicit acyclic graph, checked together with the file roles and layer directions, so a file that fits no role fails.

The core is functional: domain code is pure data and functions, application operations own transactions, and infrastructure sits behind ports. A Decider is used only where a lifecycle is complex: study sessions, mock exam attempts, work items and the editorial workflow. History that the product needs, such as learning evidence, the XP ledger and projections rebuilt from them, stays in the owning module's tables. There is no event store, no event bus and no engine that dispatches operations or workflows.

The standards that follow from this are in [docs/backend.md](../backend.md). The rewrite is done module by module; until a module is rewritten, [ADR-0027](0027-schema-ownership-and-module-layers.md) and [ADR-0036](0036-effect-service-composition.md) describe it. This extends [ADR-0012](0012-modular-monolith-and-data-ownership.md), which already chose one business system with two processes.

## Trade-offs

- One public entry costs small duplications: an endpoint's owner maps its own response instead of reusing another module's mapper.
- A port for every external need is more code than calling SQL directly. Tests do not pay for it twice: behaviour is tested against the database, and a port has an in-memory implementation only where a command or job test needs one.
- A rule that rejects unknown files makes every new kind of file a change to the lint policy.
- Without an event store, only the histories we designed for can be replayed or recalculated; a new question about the past cannot be answered from state alone.
- Legacy and rewritten modules live side by side under two sets of rules until the last one moves.

## Considered options

- **Microservices or a database per module**: rejected because one learning action spans several owners in one transaction (ADR-0012), and the team and load do not justify distributed consistency.
- **A package per module**: rejected because lint can enforce the same boundaries without the build and dependency overhead of many packages.
- **Event sourcing everywhere, or a generic event store**: rejected because most data is plain state, and the few histories that matter have their own schemas and retention rules (ADR-0023).
- **A Decider for every operation**: rejected because it adds ceremony to writes with no lifecycle.
