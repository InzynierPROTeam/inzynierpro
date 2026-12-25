# Admin application, roles and staff permissions

## Application

`apps/admin` is TanStack Start in SPA mode. The build produces a static shell and assets with no server code, deployed to Cloudflare as static assets with an `index.html` fallback. The browser calls the API directly with the shared session cookie, and route guards check the session and access on the client while a loading state is shown. Admin is an internal tool behind sign-in with no search engine audience, so SSR would only add server code, hydration and cookie forwarding. V1 disabled SSR on the root route but still shipped a Worker; SPA mode drops the Worker entirely.

## Sign-in and session

Admin uses the same Better Auth instance and the same session cookie on the parent domain as the platform (ADR-0011). It has its own sign-in page with the same methods. Signing in or out in one application does so in the other. Separate sessions would need either a second Better Auth instance with a session audience column or the API proxied through each origin, while the platform's server-side session read already requires the parent-domain cookie; neither pays off for a small editorial team. Access to the panel follows from the account's role: an account with the `user` role sees a "no access" screen with sign-out.

## Roles and permissions

Every account has one role, a `users.role` column of our own: `user` uses the platform only, `staff` enters the panel and may do what its permissions say, and `admin` may do everything. Permissions are given to a `staff` account one by one and stored in our own table. The list of permissions is code, named `resource:action`, and a permission is added together with the feature it guards, so the panel never offers access to something that does not exist. The first is `team:manage`. Later decisions and specifications that write `content.edit`, `work_items.handle` and similar mean the permissions `content:edit`, `work_items:handle`. One person may hold all of them (ADR-0009).

Fixed roles with permissions written in code, as V1 and picme have them, were rejected: every new combination of duties would need a code change. Roles defined in the panel were rejected as more code than a small team needs; they can be added on top later.

A role changes only through our API, with its guard and its history. The current session, `GET /api/v1/identity/session`, carries the role and permissions, which the panel's guards and navigation read; the API still checks access on every operation. Better Auth's admin plugin is not used: it would add banning and impersonation we do not offer.

## Authorization

Admin endpoints form the `/admin/*` group of the same API and use the same `Authentication` middleware as the platform. Middleware authorizes nothing. Every operation asks the public surface of `staff` in the application layer, as `PreparationAccess` does for learners: `StaffAccess` reads the role and permissions from PostgreSQL on every call rather than from the cached session, so revocation takes effect at once, and the operation is refused with 403. Because commands and queries make the check, MCP tools reuse the same rules by calling the same operations. A change checks inside its transaction, under the team lock ([Staff authorisation](../backend.md#staff-authorisation)). Admin endpoints use the per-account read and write limits of ADR-0026.

`team:manage` adds staff, changes their permissions and removes them. Only an `admin` can give the `admin` role, take it or change an admin's access. A role can only go to an existing account. The last admin cannot lose the role through the panel.

## First administrator

`POST /admin/bootstrap` with `Authorization: Bearer <ADMIN_BOOTSTRAP_TOKEN>` gives the `admin` role to an existing account identified by e-mail. It is refused once any admin exists, including one waiting for account deletion, does not exist (404) while the token is unset, and has its own per-client-address limit. The operator removes the token after use. Locally, the technical seed takes the account as an argument (`--admin <email>`), as it takes the demo learner (`--demo <email>`), instead of environment variables.

## Decision trace and history

Each module records who made its decisions and when in its own data, for example the publisher of a revision or a work item's events; that trace is the source of truth and is shown in context. The `staff` module records every change of a role or permission: the actor, the account, what was added or removed and the time, with the bootstrap and the seed as their own actors. The command that makes the change writes it.

The staff activity log records one entry per successful mutating admin operation, including bootstrap and repeated successful calls. Each command declares its operation and records the actor, target and UTC time in the same transaction as the change. The staff module keeps user targets in a separate foreign key from editorial resource IDs so account deletion clears both actor and target references. The technical seed remains in access history only. Team managers (`team:manage`) can page through `GET /admin/activity`, optionally filtered by actor. The endpoint inventory test checks declarations against the admin API. A global audit log with before and after JSON was rejected: it duplicates domain data in untyped form, depends on every operation remembering to write it, and makes account deletion search inside JSON.

Deleting a staff member's account removes their permissions. The history and domain traces keep the entries with the actor anonymized as a deleted person (ADR-0023). Deleting the last admin is allowed, because the bootstrap remains.

## Language

Admin is in Polish and English from the start, the one exception to the Polish-only clients of ADR-0016. It follows the Paraglide setup of the picme admin: an inlang project with `pl` as the base locale, nested message keys in `messages/{pl,en}.json`, and the `url → cookie → preferredLanguage → baseLocale` strategy, with Polish paths without a prefix and English under `/en/` through translated pathnames. Improvements over picme: inlang plugins pinned locally instead of loaded from a CDN with a floating major version, a project-prefixed locale cookie, plural variants instead of concatenated text, `Intl` formatting of dates and numbers, tests that both message files have the same keys and that every route has translated pathnames, and a lint rule against hard-coded UI text where it can work without false positives. The API never sends translated text; admin translates errors by their `type`. Domain content stays Polish.

## Tables

Admin lists use one DataTable in `packages/ui`, built from scratch on our UI SDK primitives with headless TanStack Table. Ready-made shadcn data tables such as Dice UI's were rejected because they build on Base UI rather than our UI SDK. It is composed from parts that share the table through context, following the composition patterns of shadcn: a page assembles the toolbar, the content and the pagination it needs, instead of switching one component with props. Loading, error and empty states are their own components. The page owns the state and keeps all of it, hidden columns included, in validated route search params, so a filtered list can be linked and `packages/ui` depends on neither the router nor the API nor Paraglide. Sortable columns are listed in the contract. Lists page by offset (ADR-0014).

## Navigation

The panel uses the shadcn sidebar component: it collapses, remembers whether it was open and becomes a drawer on narrow screens.
