# @inzpro/ui

Shared web UI based on shadcn conventions and ui-sdk primitives.

**Runtime:** React DOM applications built with Tailwind CSS v4.

Own primitives, generic error/404 views, theme controls, mobile menu behavior, consent UI and optional tracking adapters. Applications supply navigation destinations, data, callbacks and public settings. CookieConsent publishes restored consent and preference changes through onConsentChange and synchronizes Google Consent Mode. Applications use that callback to load GTM after analytics or advertising consent and to grant or revoke Meta Pixel consent. Loaders avoid duplicate initialization and do not read application env. The automatic host blocker is disabled because it also blocks GTM with analytics-only consent; additional third-party embeds need their own consent integration. GTM tags must respect their respective consent categories. Theme initialization uses TanStack Router ScriptOnce.

The package owns the shared Tailwind theme in `src/styles/globals.css`: Tailwind and shadcn imports, the font, theme variants, design tokens and base styles. It also scans the sources of this package and of `apps/*`. An application imports it at the top of its own stylesheet and adds only app-specific classes after it.

Add shadcn components from this package (`pnpm exec shadcn add <component>` in `packages/ui`). The platform's `components.json` cannot resolve `@inzpro/ui/*` yet, because applications consume the built `dist` while the CLI needs a source path alias.

## Usage

```css
@import '@inzpro/ui/globals.css';
```

```ts
import { Button } from '@inzpro/ui/components/button'
import { ThemeProvider } from '@inzpro/ui/providers/theme-provider'
```

## Dependencies

The permitted workspace directions are defined in [policy.ts](../tools/src/oxlint/architecture-policy.ts). Follow the [architecture guide](../../docs/architecture.md) for imports, wildcard exports, test exceptions and verification.

## Data table

`components/data-table/*` is a table for server-paginated lists on headless TanStack Table, composed from parts that share one table instance. A page creates the instance with `useDataTable`, keeps its state (usually in route search params) and puts in only the parts it needs. Nothing in it knows about routers, APIs or translations; every label comes in through `labels`.

```tsx
const table = useDataTable({
  columns,
  rows: query.data?.data,
  total: query.data?.meta.total,
  getRowId,
  sorting,
  onSortingChange,
  pagination,
  onPaginationChange,
  hiddenColumns,
  onHiddenColumnsChange,
})

return (
  <DataTable
    table={table}
    labels={labels}
  >
    <DataTableToolbar>
      <DataTableSearch
        value={search}
        onValueChange={changeSearch}
      />
      <DataTableViewOptions />
    </DataTableToolbar>
    <DataTableContent>
      <DataTableRows />
    </DataTableContent>
    <DataTablePagination>
      <DataTableTotal />
      <DataTablePageSize options={pageSizeOptions} />
      <DataTablePageJump />
      <DataTablePageButtons />
    </DataTablePagination>
  </DataTable>
)
```

- **Body.** `DataTableContent` renders the headings; the page gives it `DataTableRows`, `DataTableLoading`, `DataTableError` or `DataTableEmpty`.
- **Columns.** Build them with `createDataTableColumnHelper`. A column's `header` string also names it in `DataTableViewOptions`; `enableHiding: false` leaves it out and `enableSorting: false` drops the sort button. Sorting never reorders rows: the server does.
- **State.** A page owns it. Selection is the exception: the table keeps it unless the page passes `selection`.
- **Columns once.** Define them at module level or in `useState`; new cell functions remount their cells.
- **Selection and row actions** are ordinary display columns built from `DataTableSelectAll`, `DataTableSelectRow`, `DataTableActionsHeader` and `DataTableActions`. `DataTableSelectedCount` shows how many rows are selected.
- **Cells.** `cells` also has `DataTableDateCell`, `DataTableBooleanCell` and `DataTableTextCell`.
- **Extending.** Column pinning, resizing and per-column filters are TanStack Table features: register them in `columns.ts` and add their state to `useDataTable` and their controls as new parts.

## Sidebar

`components/sidebar` is the shadcn off-canvas sidebar, trimmed to the parts in use. It remembers whether it is open in a cookie, toggles with Cmd/Ctrl+B and becomes a drawer below 768 px. The application passes its labels.

## Rich text

`components/rich-text` renders [rich content](../../docs/rich-content.md) with the shared Typeset styles from `src/styles/typeset.css`. Callers pass the content and its asset addresses from the API response. `size` picks a typeset preset (`default` is `typeset-docs`, `compact` is `typeset-compact`) defined beside it in `globals.css`.

## Rich text editor

`components/rich-text-editor/*` edits [rich content](../../docs/rich-content.md) on Tiptap and supports exactly its schema: pasted content is reduced to supported elements. It is controlled and composed from parts; a page puts in only the parts it needs. It loads no data and knows no translations: labels, asset addresses and the image upload come in as props.

```tsx
<RichTextEditor
  value={value}
  onValueChange={setValue}
  labels={labels}
  assets={assets}
>
  <RichTextEditorToolbar>
    <RichTextEditorHistory />
    <RichTextEditorMarks />
    <RichTextEditorBlocks />
    <RichTextEditorTableControls />
    <RichTextEditorImageButton onUpload={uploadImage} />
  </RichTextEditorToolbar>
  <RichTextEditorContent />
</RichTextEditor>
```

The root, content and `RichTextEditorPreview` (the learner renderer on the current value) come from `editor`, the toolbar parts from `toolbar` and `RichTextEditorImageButton` from `image`. `onUpload(file)` resolves with the asset's `id` and `url`; a rejection is reported in a toast as `labels.imageUploadFailed`, so the application mounts `Toaster`.

## Tree

`components/tree` styles the ui-sdk Tree parts for hierarchies with checkboxes or selection. The root keeps ui-sdk's state and keyboard behaviour; a caller composes each `TreeItem` from a `TreeItemRow` (indicator, checkbox, label and anything else, such as a count) and a `TreeGroup` with the child items.

## Back link

`components/back-link` links to the page the user came from and names it by that route's `staticData.backLabel`, or follows `fallback`. It declares that route option. The application passes `fallbackLabel` and tracks origins with `@inzpro/react-utils/back-navigation`; see [frontend.md](../../docs/frontend.md#back-navigation).

## Suspense queries

`components/containers/suspense-query-boundary` provides a resettable `SuspenseQueryWrapper`, render-prop `SuspenseQuery` and `WithSuspenseQuery`. The wrapper coordinates React Suspense, an error boundary and TanStack Query error reset. Loading, empty and error presentations are supplied by the consumer; `undefined` fallbacks render nothing in the shared package.

`components/containers/suspense-infinite-query-boundary` provides the equivalent infinite-query render props, preserving page parameters, cursor types and next-page controls. Both empty-aware containers require `isDataEmpty(data)`, which receives the selected data after `options.select`; no array, null or page-count heuristics are applied. When `isDataEmpty` of `SuspenseQuery` is a type predicate, such as the inferred `data => data === null`, children receive the data without the excluded type. Query-function data and selected data are inferred independently, while the cache retains the original response. The `With…` variants expose the query result without handling empty states. Application-level defaults should compose the existing `Empty` primitives directly, keeping copy and routes outside this package.

`pnpm exec turbo test --filter=@inzpro/ui` runs all UI tests without React Compiler and repeats the container tests with the platform's React 19 compiler settings. The refetch regressions count React Profiler commits and render-prop calls rather than asserting environment-dependent timing thresholds.

## Card

Keep the shadcn header/content/footer composition. Card sizes are `md` (default), `sm` and `xs`; the root owns both spacing and radius through inherited CSS variables, including header, footer and edge images. Rounded sizes descend from 4xl to 3xl to 2xl. Background variants do not change composition.

## Timeline and progressive blur

`components/timeline` styles the ui-sdk horizontal-capable Timeline parts (items, markers, titles, times). It sets no positions, so a caller that scales events along an axis places the items itself.

`components/progressive-blur` fades and blurs one edge of a positioned container (`left`, `right`, `top`, `bottom`) and is adapted from Skiper UI skiper41. It fades into `--card` by default; override `--progressive-blur-color`, `--progressive-blur-size` and `--progressive-blur-amount` through `className` when the surface differs.
