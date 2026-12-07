import { RuleTester } from 'oxlint/plugins-dev'

import { listWrapperAboveSuspenseRule } from './list-wrapper-above-suspense.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'tsx' } } })
const filename = '/repo/apps/platform/src/features/notes/components/NoteList.tsx'
const error = { messageId: 'wrapper' }

tester.run('conventions/list-wrapper-above-suspense', listWrapperAboveSuspenseRule, {
  valid: [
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
