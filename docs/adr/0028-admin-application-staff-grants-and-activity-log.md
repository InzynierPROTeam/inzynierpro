# Admin application, staff grants and activity log

## Application

`apps/admin` is TanStack Start in SPA mode. The build produces a static shell and assets with no server code, deployed to Cloudflare as static assets with an `index.html` fallback. The browser calls the API directly with the shared session cookie, and route guards check the session and grants on the client while a loading state is shown. Admin is an internal tool behind sign-in with no search engine audience, so SSR would only add server code, hydration and cookie forwarding. V1 disabled SSR on the root route but still shipped a Worker; SPA mode drops the Worker entirely.

## Sign-in and session

Admin uses the same Better Auth instance and the same session cookie on the parent domain as the platform (ADR-0011). It has its own sign-in page with the same methods. Signing in or out in one application does so in the other. Separate sessions would need either a second Better Auth instance with a session audience column or the API proxied through each origin, while the platform's server-side session read already requires the parent-domain cookie; neither pays off for a small editorial team. Access to the panel follows only from grants: a signed-in account without any grant sees a "no access" screen with sign-out.

## Staff grants

Grants are assigned to an account one by one, without roles: `content.edit`, `content.verify`, `content.publish` (including withdrawal), `submissions.handle`, `sources.manage`, `chambers.manage` and `staff.manage`. One person may hold all of them (ADR-0009). Editorial MCP (stage 4) requires `content.edit`. V1 used the Better Auth admin plugin with roles and per-table CRUD statements; we rejected it because roles are coarser than editorial decisions and it ties authorization to the auth library.

Admin endpoints form the `/admin/*` group of the same API. The `StaffAuthentication` middleware only authenticates: it requires a session, reads the account's grants from PostgreSQL on every request, so revocation takes effect at once, rejects an account without grants with 403 `staff_access_required` and provides `CurrentStaff`. It never checks a specific grant. Authorization lives in application-layer policies (`*.policy.ts`), as `requirePathAccess` does for learners: the `staff` module's `requireGrant` and each module's domain policies. Commands and queries call the policies, so MCP tools reuse the same rules by calling the same operations. Admin endpoints use the per-account read and write limits of ADR-0026.

`staff.manage` adds and removes people and their grants. A grant can only go to an existing account. The last holder of `staff.manage` cannot lose it through the panel.

## First administrator

As in V1, `POST /admin/bootstrap` with `Authorization: Bearer <ADMIN_BOOTSTRAP_TOKEN>` gives every grant to an existing account identified by e-mail. It is refused once any account holds `staff.manage`, does not exist (404) while the token is unset, and has its own per-client-address limit. The operator removes the token after use. Locally, the technical seed takes the account as an argument (`--admin <email>`), as it takes the demo learner (`--demo <email>`), instead of environment variables.

## Decision trace and activity log

Each module records who made its decisions and when in its own data, for example the publisher of a revision or a work item's events; that trace is the source of truth and is shown in context. In addition, a thin staff activity log records the actor, operation name, target type and ID and time of every successful mutating admin operation, without content. The shared entry layer of admin endpoints writes it automatically, and the MCP entry layer will do the same, so no operation can forget it. The panel shows it per person and per target. The `staff` module also keeps the history of granted and revoked grants, with the bootstrap as its own actor.

A global audit log with before and after JSON was rejected: it duplicates domain data in untyped form, depends on every operation remembering to write it, and makes account deletion search inside JSON.

Deleting a staff member's account removes their grants. The activity log, grant history and domain traces keep the entries with the actor anonymized as a deleted person (ADR-0023). Deleting the last `staff.manage` holder is allowed, because the bootstrap remains.

## Language

Admin is in Polish and English from the start, the one exception to the Polish-only clients of ADR-0016. It follows the Paraglide setup of the picme admin: an inlang project with `pl` as the base locale, nested message keys in `messages/{pl,en}.json`, and the `url → cookie → preferredLanguage → baseLocale` strategy, with Polish paths without a prefix and English under `/en/` through translated pathnames. Improvements over picme: inlang plugins pinned locally instead of loaded from a CDN with a floating major version, a project-prefixed locale cookie, plural variants instead of concatenated text, `Intl` formatting of dates and numbers, tests that both message files have the same keys and that every route has translated pathnames, and a lint rule against hard-coded UI text where it can work without false positives. The API never sends translated text; admin translates errors by their `type`. Domain content stays Polish.

## Tables

Admin lists use one DataTable in `packages/ui`, built from scratch on our UI SDK primitives with headless TanStack Table. Ready-made shadcn data tables such as Dice UI's were rejected because they build on Base UI rather than our UI SDK. The table is controlled: pagination, sorting, filters and column visibility come in as props and changes go out through callbacks, so `packages/ui` depends on neither the router nor the API nor Paraglide. Admin keeps the state in validated route search params, so filtered lists can be linked. Labels come in as props. Features attach through column definitions and optional slots, so new ones never require changing existing tables. Column visibility is remembered per table in browser storage. Lists page by offset (ADR-0014).
