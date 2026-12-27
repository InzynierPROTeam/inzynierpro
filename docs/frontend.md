# Frontend applications

Rules shared by every web application under `apps/`: `platform`, `admin` and any added later. What only one application does has its own document, such as [platform.md](platform.md). Feature folder layout, UI composition and forms are in [CODING_STANDARDS.md](../CODING_STANDARDS.md).

`apps/platform` is the reference. Before adding a page, layout, boundary or guard to another application, find how the platform does it and use the same shape and names. A second copy that would stay identical moves to a package.

## Reference implementations

| When building                                                         | Start with                                                                                                                                                                                  |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A details section with static navigation and loading states           | [QuestionDetailsSection](../apps/platform/src/features/written/components/QuestionDetailsSection.tsx)                                                                                       |
| A list with a shared container for loading, results and errors        | [FavoriteQuestionList](../apps/platform/src/features/favorites/components/FavoriteQuestionList.tsx)                                                                                         |
| A question row with a matching skeleton                               | [QuestionListItem](../apps/platform/src/components/QuestionListItem.tsx)                                                                                                                    |
| A validated form                                                      | [SignInForm](../apps/platform/src/features/auth/components/SignInForm.tsx)                                                                                                                  |
| Application defaults for loading, errors and empty results            | [SuspenseQueryBoundary](../apps/platform/src/components/SuspenseQueryBoundary.tsx)                                                                                                          |
| An admin selector with server-side search                             | [ChoiceCombobox](../apps/admin/src/components/ChoiceCombobox.tsx) and [useDebouncedSearch](../apps/admin/src/hooks/useDebouncedSearch.ts)                                                   |
| A list page: heading, add button and table                            | [BlueprintsSection](../apps/admin/src/features/mockExamBlueprints/components/BlueprintsSection.tsx)                                                                                         |
| A table with a details link, sticky actions column and URL pagination | [BlueprintsTable](../apps/admin/src/features/mockExamBlueprints/components/BlueprintsTable.tsx)                                                                                             |
| A table with filters and search kept in the URL                       | [QuestionsTable](../apps/admin/src/features/writtenContent/components/QuestionsTable.tsx) and [CatalogueFilters](../apps/admin/src/features/writtenContent/components/CatalogueFilters.tsx) |
| A row menu for several actions                                        | [TeamMemberRowMenu](../apps/admin/src/features/team/components/TeamMemberRowMenu.tsx)                                                                                                       |
| An add page that opens the new record                                 | [NewBlueprintSection](../apps/admin/src/features/mockExamBlueprints/components/NewBlueprintSection.tsx)                                                                                     |
| A details page with a not-found state                                 | [CategorySection](../apps/admin/src/features/oralCategories/components/CategorySection.tsx)                                                                                                 |
| Choosing qualification paths in a tree                                | [OralPathsForm](../apps/admin/src/features/oralContent/components/paths/OralPathsForm.tsx)                                                                                                  |
| Reordering records in a table                                         | [PathCategoryOrder](../apps/admin/src/features/oralCategories/components/PathCategoryOrder.tsx)                                                                                             |
| A confirmed action such as delete or withdraw                         | [DeleteCategory](../apps/admin/src/features/oralCategories/components/DeleteCategory.tsx)                                                                                                   |
| Text inputs in a form, as `Field` and `FieldLabel`                    | [CategoryForm](../apps/admin/src/features/oralCategories/components/CategoryForm.tsx)                                                                                                       |
| Invalidating the cache after an admin mutation                        | [useInvalidateBlueprints](../apps/admin/src/features/mockExamBlueprints/hooks/useInvalidateBlueprints.ts)                                                                                   |

Every mutation has its own hook file, `features/<feature>/hooks/useXMutation.ts`, which holds the `useMutation` call and its cache updates. The component calls the hook and owns the toast.

An admin entity has three pages, each with its own route: the list, `add` and `$id`, as in [qualification-scopes](../apps/admin/src/routes/_authenticated/_staff/qualification-scopes).

## Routes and guards

- `_notauthenticated` holds guest-only pages and `_authenticated` pages that need a session. Narrower guards nest under `_authenticated`.
- Guards read the shared session query for `GET /api/v1/identity/session`, which carries the account's role and permissions, and check inline in `beforeLoad`.
- Every route sets its title in `head` through the `seo` helper of the application's `config/app.ts`.

## Page layout

- A section is a `<section>` with `app-layout-section` inside an application shell and `layout-section` on public and sign-in pages.
- A section heading is a `SectionHeader`. The page title renders as `h1` and its actions sit in `SectionHeaderActions`.

## Back navigation

A sub-page links back with the application's `components/BackLink.tsx` and a typed `fallback`. It wraps `BackLink` from `@inzpro/ui` with the application's default label.

`@inzpro/react-utils/back-navigation` records, per history entry, the in-app entry the user came from, keyed by the TanStack Router key and kept in sessionStorage; the router tracks it in the browser only. The URL stays clean and the origin survives reloads and back/forward. A push to another page comes from the current page; search-only pushes and replacing redirects keep the existing origin.

Only routes with `staticData.backLabel` are back targets, and the label names the link. A translated application passes the message function, so the label follows the locale. When the origin is a back target, the link steps back through history, which keeps filters and scroll; otherwise (direct entry, new tab, sign-in) it follows the fallback or renders nothing.

## Current time

A component that renders text or a branch depending on the current time takes it from `useCurrentTime` in `@inzpro/react-utils/current-time` and passes it to the date helpers. The server render and hydration share the time that the root route's loader recorded, then each render reads the browser clock. The hook does not render again on its own when time passes. Reading the clock while rendering breaks hydration whenever the server and the browser are on two sides of a minute, hour or midnight. Event handlers read `getCurrentDate` directly.

## Loading data

- `@inzpro/ui` owns the generic Suspense and error-reset containers. Each application's `components/SuspenseQueryBoundary.tsx` supplies its error and empty states and exports `SuspenseQueryWrapper` and `SuspenseQuery`. Features may replace any state.
- A component renders query data with `SuspenseQueryWrapper`, its skeleton as `fallback`, around `SuspenseQuery` with render-prop children.
- A route loader prefetches exactly the queries its page renders, in parallel, and ignores their failures so each section shows its own error state.
- Whatever the platform server-renders from a query reads it in a `SuspenseQuery`, or with `useSuspenseQuery` inside a `SuspenseQuery` for the same query. A streamed query can arrive between the server render and hydration, so `useQuery` there would render something the server did not. Where an element shows without the data, such as a button the data only disables, the `fallback` and `errorFallback` render that element.
- A failed `SuspenseQuery` stays in its `errorFallback`, which does not observe the query: nothing reads it again, and data that arrives later is never shown. Where the platform's `errorFallback` stands in for an element the data changes or adds, it renders [RecoveringQuery](../apps/platform/src/components/RecoveringQuery.tsx) with the same options and children, and the stand-in as `fallback`. It reads with `useQuery`, which is safe there because an `errorFallback` is never in the server HTML.
- `useQuery` is for data that never reaches the server HTML: it feeds a click handler, or a menu or dialog that mounts when opened.
- Ordinary catalogue queries cache one page per key; infinite queries use their own keys.
