import { RuleTester } from 'oxlint/plugins-dev'

import { listWrapperAboveSuspenseRule } from './list-wrapper-above-suspense.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'tsx' } } })
const filename = '/repo/apps/platform/src/features/notes/components/NoteList.tsx'
const error = { messageId: 'wrapper' }

tester.run('conventions/list-wrapper-above-suspense', listWrapperAboveSuspenseRule, {
  valid: [
    {
      filename,
      code: `const Draft = () => (
          <SuspenseQuery isDataEmpty={isNull} noDataFallback={null}>
            {draft => (
              <>
                <SectionHeader>
                  <SectionHeaderContent>
                    <SectionHeaderTitle>{m['content.draft']()}</SectionHeaderTitle>
                  </SectionHeaderContent>
                </SectionHeader>
                <Editor draft={draft} />
              </>
            )}
          </SuspenseQuery>
        )`,
    },
    {
      filename,
      code: 'const Title = () => <SuspenseQuery>{item => item.closed && <h2>Closed</h2>}</SuspenseQuery>',
    },
    {
      filename,
      code: `const Title = () => (
          <SuspenseQuery>{item => <h2>{m.title({ name: item.name })}</h2>}</SuspenseQuery>
        )`,
    },
    {
      filename,
      code: `const Section = () => (
          <SuspenseQueryWrapper fallback={<div className="skeleton" />}>
            <SuspenseQuery>{data => <div className="results">{data}</div>}</SuspenseQuery>
          </SuspenseQueryWrapper>
        )`,
    },
    {
      filename,
      code: `const Section = () => (
          <section className="app-layout-section">
            <h2>History</h2>
            <SuspenseQueryWrapper fallback={<RowsSkeleton />}>
              <Rows />
            </SuspenseQueryWrapper>
          </section>
        )`,
    },
    {
      filename,
      code: 'const Title = () => <SuspenseQuery>{item => <h2>{item.name}</h2>}</SuspenseQuery>',
    },
    { filename, code: 'const RowSkeleton=()=> <div className="layout-section-extra"/>' },
    {
      filename,
      code: `const NoteList = () => (
        <ItemGroup render={<ul />}>
          <SuspenseQueryWrapper fallback={<NoteListSkeleton />}>
            <SuspenseInfiniteQuery options={options}>
              {({ data }) => data.map(note => <NoteItem key={note.id} note={note} />)}
            </SuspenseInfiniteQuery>
          </SuspenseQueryWrapper>
        </ItemGroup>
      )`,
    },
    {
      filename,
      code: `const NoteListSkeleton = () => (
        <>
          <NoteItemSkeleton />
          <NoteItemSkeleton />
        </>
      )`,
    },
    {
      filename,
      code: `const ResultCard = () => (
        <SuspenseQuery options={options}>
          {result => (
            <Card>
              <ItemGroup>{result.rows.map(row => <Row key={row.id} row={row} />)}</ItemGroup>
            </Card>
          )}
        </SuspenseQuery>
      )`,
    },
    {
      filename: '/repo/apps/platform/src/features/notes/components/NoteList.test.tsx',
      code: 'const NoteListSkeleton = () => <ItemGroup />',
    },
    {
      filename: '/repo/packages/ui/src/components/item.tsx',
      code: 'const ItemSkeleton = () => <ItemGroup />',
    },
  ],
  invalid: [
    {
      filename,
      code: "const Title = () => <SuspenseQuery>{item => <h2>{m['work.history']()}</h2>}</SuspenseQuery>",
      errors: [error],
    },
    {
      filename,
      code: `const Section = () => (
          <SuspenseQueryWrapper
            fallback={
              <ol className="divide-y">
                <Skeleton />
              </ol>
            }
          >
            <SuspenseQuery>{data => <ol className="divide-y">{data}</ol>}</SuspenseQuery>
          </SuspenseQueryWrapper>
        )`,
      errors: [error],
    },
    {
      filename,
      code: `const Section = () => (
          <SuspenseQuery>
            {data => (
              <>
                <SectionHeader>
                  <SectionHeaderContent>
                    <SectionHeaderTitle>Entries</SectionHeaderTitle>
                  </SectionHeaderContent>
                </SectionHeader>
                {data}
              </>
            )}
          </SuspenseQuery>
        )`,
      errors: [error],
    },
    {
      filename,
      code: `const Section = () => (
          <SuspenseQueryWrapper
            fallback={
              <section className="app-layout-section gap-4">
                <Skeleton />
              </section>
            }
          >
            <Content />
          </SuspenseQueryWrapper>
        )`,
      errors: [error],
    },
    {
      filename,
      code: 'const SectionSkeleton = () => <section className="gap-8 layout-section" />',
      errors: [error],
    },
    {
      filename,
      code: `const Section = () => (
          <SuspenseQuery>
            {item => <section className="app-layout-section">{item.name}</section>}
          </SuspenseQuery>
        )`,
      errors: [error],
    },
    {
      filename,
      code: `const Section = () => (
          <SuspenseQuery>
            {item => (
              <>
                <h2>History</h2>
                {item.name}
              </>
            )}
          </SuspenseQuery>
        )`,
      errors: [error],
    },
    {
      filename,
      code: `const NoteList = () => (
        <SuspenseQueryWrapper>
          <SuspenseInfiniteQuery options={options}>
            {({ data }) => (
              <div className="flex flex-col gap-4">
                <ItemGroup render={<ul />}>
                  {data.map(note => <NoteItem key={note.id} note={note} />)}
                </ItemGroup>
              </div>
            )}
          </SuspenseInfiniteQuery>
        </SuspenseQueryWrapper>
      )`,
      errors: [error],
    },
    {
      filename,
      code: `const NoteList = () => (
        <SuspenseQueryWrapper fallback={<ItemGroup><NoteItemSkeleton /></ItemGroup>}>
          <NoteListContent />
        </SuspenseQueryWrapper>
      )`,
      errors: [error],
    },
    {
      filename,
      code: `const NoteListSkeleton = () => (
        <ItemGroup render={<ul />}>
          <NoteItemSkeleton />
        </ItemGroup>
      )`,
      errors: [error],
    },
    {
      filename,
      code: `function NoteListError() {
        return <ItemGroup><Empty /></ItemGroup>
      }`,
      errors: [error],
    },
  ],
})
