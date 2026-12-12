import * as React from 'react'

export type DataTableLabels = {
  readonly table: string
  readonly search: string
  readonly columns: string
  readonly loading: string
  readonly empty: string
  readonly error: string
  readonly retry: string
  readonly rowActions: string
  readonly selectAllRows: string
  readonly selectRow: string
  readonly yes: string
  readonly no: string
  readonly rowsPerPage: string
  readonly page: string
  readonly ofPages: (pageCount: number) => string
  readonly previousPage: string
  readonly nextPage: string
  readonly total: (total: number) => string
  readonly selected: (count: number) => string
}

export const DataTableLabelsContext = React.createContext<DataTableLabels | null>(null)

export const useDataTableLabels = () => {
  const labels = React.use(DataTableLabelsContext)

  if (labels === null) {
    throw new Error('DataTable parts must be used within a DataTable.')
  }

  return labels
}
