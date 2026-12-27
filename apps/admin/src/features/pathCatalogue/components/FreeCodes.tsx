import { Array as Arr } from 'effect'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { m } from '~admin/paraglide/messages.js'

type FreeCodesProps<Code extends string> = {
  codes: ReadonlyArray<Code>
  taken: ReadonlyArray<{ readonly code: string }>
  children: (free: readonly [Code, ...Array<Code>]) => React.ReactElement
}

export const FreeCodes = <Code extends string>({
  codes,
  taken,
  children,
}: FreeCodesProps<Code>) => {
  const free = codes.filter(code => !taken.some(entry => entry.code === code))

  return Arr.isArrayNonEmpty(free) ? (
    children(free)
  ) : (
    <EmptyMessage title={m['pathCatalogue.noCodes']()} />
  )
}
