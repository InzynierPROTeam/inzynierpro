import { act, useState } from 'react'
import { describe, expect, test } from 'vitest'
import { DropdownMenuItem } from '~ui/components/dropdown-menu.js'
import { render } from '~ui/test/render.js'

import {
  DataTableActions,
  DataTableActionsHeader,
  DataTableBooleanCell,
  DataTableSelectAll,
  DataTableSelectRow,
} from './cells.js'
import { createDataTableColumnHelper } from './columns.js'
import type { DataTableLabels } from './context.js'
import { DataTable, DataTableContent, DataTableRows, DataTableToolbar } from './data-table.js'
import {
  DataTablePageButtons,
  DataTablePageJump,
  DataTablePagination,
  DataTableSelectedCount,
  DataTableTotal,
} from './pagination.js'
import { DataTableSearch } from './search.js'
import { DataTableEmpty, DataTableError, DataTableLoading } from './states.js'
import { type DataTablePageState, type DataTableSorting, useDataTable } from './use-data-table.js'
import { DataTableViewOptions } from './view-options.js'

type Person = { readonly id: string; readonly name: string; readonly email: string }

const helper = createDataTableColumnHelper<Person>()

const columns = helper.columns([
  helper.display({
    id: 'select',
    enableHiding: false,
    header: () => <DataTableSelectAll />,
    cell: ({ row }) => <DataTableSelectRow row={row} />,
  }),
  helper.accessor('name', { header: 'Name', enableHiding: false }),
  helper.accessor('email', { header: 'E-mail' }),
  helper.display({
    id: 'confirmed',
    header: 'Confirmed',
    cell: ({ row }) => <DataTableBooleanCell value={row.original.id === '1'} />,
  }),
  helper.display({
    id: 'actions',
    enableHiding: false,
    header: () => <DataTableActionsHeader />,
    cell: ({ row }) => (
      <DataTableActions label={`Actions for ${row.original.name}`}>
        <DropdownMenuItem>Edit</DropdownMenuItem>
      </DataTableActions>
    ),
  }),
])

const people: ReadonlyArray<Person> = [
  { id: '1', name: 'Anna Nowak', email: 'anna@example.com' },
  { id: '2', name: 'Jan Kowalski', email: 'jan@example.com' },
]

const labels: DataTableLabels = {
  table: 'People',
  search: 'Search',
  columns: 'Columns',
  loading: 'Loading people',
  empty: 'Nobody found',
  error: 'Could not load people',
  retry: 'Try again',
  rowActions: 'Actions',
  selectAllRows: 'Select all',
  selectRow: 'Select row',
  yes: 'Yes',
  no: 'No',
  rowsPerPage: 'Rows per page',
  page: 'Page',
  ofPages: pageCount => `of ${pageCount}`,
  previousPage: 'Previous page',
  nextPage: 'Next page',
  total: total => `${total} people`,
  selected: count => `${count} selected`,
}

type Reported = {
  readonly sorting: Array<DataTableSorting>
  readonly pages: Array<DataTablePageState>
  readonly hidden: Array<ReadonlyArray<string>>
  readonly searches: Array<string>
  readonly selections: Array<ReadonlyArray<string>>
  readonly retries: Array<true>
}

const reporter = (): Reported => ({
  sorting: [],
  pages: [],
  hidden: [],
  searches: [],
  selections: [],
  retries: [],
})

type PeopleTableProps = {
  body?: 'rows' | 'loading' | 'empty' | 'error'
  page?: number
  hidden?: ReadonlyArray<string>
  reported?: Reported
  selected?: ReadonlyArray<string>
}

function PeopleTable({
  body = 'rows',
  page = 1,
  hidden = [],
  reported,
  selected,
}: PeopleTableProps) {
  const [hiddenColumns, setHiddenColumns] = useState(hidden)

  const table = useDataTable({
    columns,
    rows: body === 'rows' ? people : undefined,
    total: 45,
    getRowId: person => person.id,
    sorting: { column: 'name', direction: 'asc' },
    onSortingChange: next => reported?.sorting.push(next),
    pagination: { page, pageSize: 20 },
    onPaginationChange: next => reported?.pages.push(next),
    hiddenColumns,
    onHiddenColumnsChange: next => {
      reported?.hidden.push(next)
      setHiddenColumns(next)
    },
    ...(selected !== undefined && {
      selection: {
        selectedRowIds: selected,
        onSelectedRowIdsChange: next => reported?.selections.push(next),
      },
    }),
  })

  return (
    <DataTable
      table={table}
      labels={labels}
    >
      <DataTableToolbar>
        <DataTableSearch
          value=""
          onValueChange={value => reported?.searches.push(value)}
        />
        <DataTableViewOptions />
        <button type="button">Add person</button>
      </DataTableToolbar>
      <DataTableContent aria-busy={body === 'loading'}>
        {body === 'rows' && <DataTableRows />}
        {body === 'loading' && <DataTableLoading />}
        {body === 'empty' && <DataTableEmpty />}
        {body === 'error' && <DataTableError onRetry={() => reported?.retries.push(true)} />}
      </DataTableContent>
      <DataTablePagination>
        <DataTableTotal />
        <DataTableSelectedCount />
        <DataTablePageJump />
        <DataTablePageButtons />
      </DataTablePagination>
    </DataTable>
  )
}

const button = (name: string) => {
  const found = [...document.querySelectorAll<HTMLElement>('button, [role^="menuitem"]')].find(
    element => (element.getAttribute('aria-label') ?? element.textContent?.trim()) === name,
  )

  if (found === undefined) {
    throw new Error(`No button named ${name}`)
  }

  return found
}

const press = (element: HTMLElement) => act(async () => element.click())

const columnToggle = (name: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]')].find(
    element => element.textContent?.trim() === name,
  )!

const headings = (container: HTMLElement) =>
  [...container.querySelectorAll('thead th')].map(heading => heading.textContent)

const type = (input: HTMLInputElement, value: string) =>
  act(async () => {
    Reflect.set(HTMLInputElement.prototype, 'value', value, input)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })

const jumpTo = async (container: HTMLElement, value: string) => {
  const input = container.querySelector<HTMLInputElement>('input[aria-label="Page"]')!

  await type(input, value)
  await act(async () => input.form?.requestSubmit())
}

describe('DataTable', () => {
  test('shows the rows, their cells, the total and the current page', async () => {
    const container = await render(<PeopleTable />)

    expect(container.querySelectorAll('tbody tr')).toHaveLength(2)
    expect(container.textContent).toContain('jan@example.com')
    expect(container.textContent).toContain('45 people')
    expect(container.textContent).toContain('of 3')
    expect(container.querySelector('tbody tr')?.textContent).toContain('Yes')
    expect(button('Actions for Anna Nowak')).toBeDefined()
    expect(button('Add person')).toBeDefined()
  })

  test('reports a sort without reordering anything itself', async () => {
    const reported = reporter()
    const container = await render(<PeopleTable reported={reported} />)

    await press(button('Name'))
    await press(button('E-mail'))

    expect(reported.sorting).toEqual([
      { column: 'name', direction: 'desc' },
      { column: 'email', direction: 'asc' },
    ])
    expect(container.querySelector('th[aria-sort]')?.getAttribute('aria-sort')).toBe('ascending')
    expect(container.querySelector('tbody tr')?.textContent).toContain('Anna Nowak')
  })

  test('reports page changes and stays within the bounds', async () => {
    const reported = reporter()

    await render(<PeopleTable reported={reported} />)

    expect(button('Previous page').hasAttribute('disabled')).toBe(true)

    await press(button('Next page'))

    expect(reported.pages).toEqual([{ page: 2, pageSize: 20 }])

    await render(
      <PeopleTable
        page={3}
        reported={reported}
      />,
    )

    expect(button('Next page').hasAttribute('disabled')).toBe(true)
  })

  test('returns from a page past the end to the last one', async () => {
    const reported = reporter()

    await render(
      <PeopleTable
        page={9}
        reported={reported}
      />,
    )
    await press(button('Previous page'))

    expect(reported.pages).toEqual([{ page: 3, pageSize: 20 }])
  })

  test.each([
    ['2', 2],
    ['40', 3],
  ])('jumps to page %s', async (typed, page) => {
    const reported = reporter()
    const container = await render(<PeopleTable reported={reported} />)

    await jumpTo(container, typed)

    expect(reported.pages).toEqual([{ page, pageSize: 20 }])
  })

  test.each(['', '0', '-2'])('stays put when the page typed is "%s"', async typed => {
    const reported = reporter()
    const container = await render(<PeopleTable reported={reported} />)

    await jumpTo(container, typed)

    expect(reported.pages).toEqual([])
  })

  test('shows the current page again after a number past the end', async () => {
    const container = await render(<PeopleTable page={3} />)

    await jumpTo(container, '40')

    expect(container.querySelector<HTMLInputElement>('input[aria-label="Page"]')?.value).toBe('3')
  })

  test('reports the selection to a page that owns it', async () => {
    const reported = reporter()

    const container = await render(
      <PeopleTable
        selected={['2']}
        reported={reported}
      />,
    )

    expect(container.textContent).toContain('1 selected')

    await press(button('Select all'))

    expect(reported.selections).toEqual([['1', '2']])
  })

  test('reports what is typed into the search', async () => {
    const reported = reporter()
    const container = await render(<PeopleTable reported={reported} />)

    await type(container.querySelector<HTMLInputElement>('input[aria-label="Search"]')!, 'anna')

    expect(reported.searches).toEqual(['anna'])
  })

  test('hides and shows a column through the hidden list', async () => {
    const reported = reporter()

    const container = await render(<PeopleTable reported={reported} />)

    await press(button('Columns'))
    await press(columnToggle('E-mail'))

    expect(headings(container)).not.toContain('E-mail')

    await press(columnToggle('E-mail'))

    expect(headings(container)).toContain('E-mail')
    expect(reported.hidden).toEqual([['email'], []])
  })

  test('starts with the columns it was told to hide', async () => {
    const container = await render(<PeopleTable hidden={['email', 'unknown']} />)

    expect(headings(container)).not.toContain('E-mail')
    expect(headings(container)).toContain('Confirmed')
  })

  test('counts the selected rows', async () => {
    const container = await render(<PeopleTable />)

    expect(container.textContent).toContain('0 selected')

    await press(button('Select all'))

    expect(container.textContent).toContain('2 selected')
    expect(container.querySelectorAll('tbody tr[data-state="selected"]')).toHaveLength(2)

    await press(button('Select row'))

    expect(container.textContent).toContain('1 selected')
  })

  test('announces loading without rows', async () => {
    const container = await render(<PeopleTable body="loading" />)

    expect(container.querySelector('table')?.getAttribute('aria-busy')).toBe('true')
    expect(container.textContent).toContain('Loading people')
    expect(container.textContent).not.toContain('jan@example.com')
  })

  test('says when there is nothing to show', async () => {
    const container = await render(<PeopleTable body="empty" />)

    expect(container.textContent).toContain('Nobody found')
  })

  test('offers another try when loading failed', async () => {
    const reported = reporter()

    const container = await render(
      <PeopleTable
        body="error"
        reported={reported}
      />,
    )

    expect(container.textContent).toContain('Could not load people')

    await press(button('Try again'))

    expect(reported.retries).toHaveLength(1)
  })
})
