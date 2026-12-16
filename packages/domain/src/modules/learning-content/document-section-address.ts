import { Option, Schema } from 'effect'

const designationForms = {
  number: /^[1-9][0-9]*(?:[a-z]{0,3}|_[1-9][0-9]*)$/,
  division: /^(?:[1-9][0-9]*[a-z]{0,3}|[ivxlcdm]+)$/,
  letter: /^[a-z]{1,3}$/,
  ordinal: /^[1-9][0-9]*$/,
} as const satisfies Record<string, RegExp>

type DesignationForm = keyof typeof designationForms

const unitKinds = {
  cz: { label: 'cz.', children: ['ks', 'tyt', 'dz', 'rozdz', 'txt'], designation: 'division' },
  ks: { label: 'ks.', children: ['tyt', 'dz', 'rozdz', 'txt'], designation: 'division' },
  tyt: { label: 'tyt.', children: ['dz', 'rozdz', 'txt'], designation: 'division' },
  dz: { label: 'dz.', children: ['rozdz', 'txt'], designation: 'division' },
  rozdz: { label: 'rozdz.', children: ['odd', 'txt'], designation: 'division' },
  odd: { label: 'odd.', children: ['txt'], designation: 'division' },
  art: { label: 'art.', children: ['ust', 'pkt', 'txt'], designation: 'number' },
  par: { label: '§', children: ['ust', 'pkt', 'tir', 'txt'], designation: 'number' },
  ust: { label: 'ust.', children: ['pkt', 'tir', 'txt'], designation: 'number' },
  pkt: { label: 'pkt', children: ['lit', 'tir', 'txt'], designation: 'number' },
  lit: { label: 'lit.', children: ['tir', 'txt'], designation: 'letter' },
  tir: { label: 'tiret', children: ['dtir', 'txt'], designation: 'ordinal' },
  dtir: { label: 'podwójne tiret', children: ['txt'], designation: 'ordinal' },
  txt: { label: '', children: [], designation: 'ordinal' },
  tab: { label: 'tab.', children: [], designation: 'number' },
  zal: { label: 'zał. nr', children: ['par', 'pkt', 'tab', 'txt'], designation: 'number' },
} as const satisfies Record<
  string,
  {
    readonly label: string
    readonly children: ReadonlyArray<string>
    readonly designation: DesignationForm
  }
>

type UnitKind = keyof typeof unitKinds

const ordinalForm: DesignationForm = 'ordinal'
const textUnit: UnitKind = 'txt'

const topLevelKinds: ReadonlyArray<UnitKind> = [
  'cz',
  'ks',
  'tyt',
  'dz',
  'rozdz',
  'art',
  'par',
  'tab',
  'zal',
  'txt',
]

const divisionKinds: ReadonlyArray<UnitKind> = ['cz', 'ks', 'tyt', 'dz', 'rozdz', 'odd']

const isUnitKind = (kind: string): kind is UnitKind => Object.hasOwn(unitKinds, kind)

const isUnitDesignation = (kind: UnitKind, designation: string) =>
  designationForms[unitKinds[kind].designation].test(designation)

type Segment = { readonly kind: UnitKind; readonly designation: string }

const segmentsOf = (address: string): Option.Option<ReadonlyArray<Segment>> => {
  const segments: Array<Segment> = []
  let allowedKinds: ReadonlyArray<string> = topLevelKinds

  for (const part of address.split('/')) {
    const [kind, designation, ...rest] = part.split(':')

    if (
      kind === undefined ||
      designation === undefined ||
      rest.length > 0 ||
      !isUnitKind(kind) ||
      !allowedKinds.includes(kind) ||
      !isUnitDesignation(kind, designation)
    ) {
      return Option.none()
    }

    segments.push({ kind, designation })
    allowedKinds = unitKinds[kind].children
  }

  return Option.some(segments)
}

export const DocumentSectionAddress = Schema.String.check(
  Schema.makeFilter((address: string) => Option.isSome(segmentsOf(address)), {
    message: 'Expected a normalized document section address such as "art:5/ust:1/pkt:2"',
  }),
).pipe(Schema.brand('DocumentSectionAddress'))

export type DocumentSectionAddress = typeof DocumentSectionAddress.Type

const ordinalWords = [
  'pierwsze',
  'drugie',
  'trzecie',
  'czwarte',
  'piąte',
  'szóste',
  'siódme',
  'ósme',
  'dziewiąte',
  'dziesiąte',
  'jedenaste',
  'dwunaste',
  'trzynaste',
  'czternaste',
  'piętnaste',
  'szesnaste',
  'siedemnaste',
  'osiemnaste',
  'dziewiętnaste',
  'dwudzieste',
] as const

const isRoman = (designation: string) => /^[ivxlcdm]+$/.test(designation)

const superscriptDigits = '⁰¹²³⁴⁵⁶⁷⁸⁹'

const printDesignation = (designation: string) =>
  designation.replace(/_(\d+)$/, (_, digits: string) =>
    Array.from(digits, digit => superscriptDigits.charAt(Number(digit))).join(''),
  )

const citedDesignation = ({ kind, designation }: Segment) => {
  if (unitKinds[kind].designation === ordinalForm) {
    return ordinalWords[Number(designation) - 1] ?? designation
  }

  return isRoman(designation) ? designation.toUpperCase() : printDesignation(designation)
}

const segmentLabel = (segment: Segment) =>
  `${unitKinds[segment.kind].label} ${citedDesignation(segment)}`

const isCitable = ({ kind }: Segment) => kind !== textUnit

export const documentSectionSegment = (address: DocumentSectionAddress) =>
  Option.getOrThrow(
    Option.flatMap(segmentsOf(address), segments => Option.fromNullishOr(segments.at(-1))),
  )

export const documentSectionLabel = (address: DocumentSectionAddress) =>
  Option.getOrThrow(segmentsOf(address)).filter(isCitable).map(segmentLabel).join(' ')

export const documentUnitLabel = (address: DocumentSectionAddress) =>
  Option.getOrThrow(segmentsOf(address)).filter(isCitable).slice(-1).map(segmentLabel).join(' ')

export const enclosingUnitAddress = (address: DocumentSectionAddress) => {
  const separator = address.lastIndexOf('/')

  return separator === -1
    ? Option.none()
    : Option.some(DocumentSectionAddress.make(address.slice(0, separator)))
}

export const isCitableDocumentSection = (address: DocumentSectionAddress) =>
  isCitable(documentSectionSegment(address))

export const isDocumentDivision = (address: DocumentSectionAddress) =>
  divisionKinds.includes(documentSectionSegment(address).kind)

export const isDocumentOutlineSection = (address: DocumentSectionAddress) =>
  Option.isNone(enclosingUnitAddress(address)) || isDocumentDivision(address)

const romanized = (designation: string) =>
  isRoman(designation) ? designation.toUpperCase() : designation

const divisionMarker = (name: string) => (designation: string) =>
  Option.some(`${name} ${romanized(designation)}`)

const markers = {
  cz: divisionMarker('Część'),
  ks: divisionMarker('Księga'),
  tyt: divisionMarker('Tytuł'),
  dz: divisionMarker('Dział'),
  rozdz: divisionMarker('Rozdział'),
  odd: divisionMarker('Oddział'),
  art: designation => Option.some(`Art. ${printDesignation(designation)}.`),
  par: designation => Option.some(`§ ${printDesignation(designation)}.`),
  ust: designation => Option.some(`${printDesignation(designation)}.`),
  pkt: designation => Option.some(`${printDesignation(designation)})`),
  lit: designation => Option.some(`${printDesignation(designation)})`),
  tir: () => Option.some('–'),
  dtir: () => Option.some('–'),
  txt: () => Option.none(),
  tab: designation => Option.some(`Tabela ${printDesignation(designation)}`),
  zal: designation => Option.some(`Załącznik nr ${printDesignation(designation)}`),
} satisfies Record<UnitKind, (designation: string) => Option.Option<string>>

const markerOf = ({ kind, designation }: Segment): Option.Option<string> =>
  markers[kind](designation)

export const defaultDocumentSectionMarker = (address: DocumentSectionAddress) =>
  markerOf(documentSectionSegment(address))

export const allowsDocumentSectionChild = (address: DocumentSectionAddress, child: UnitKind) =>
  unitKinds[documentSectionSegment(address).kind].children.some(kind => kind === child)

const independentUnits: ReadonlyArray<UnitKind> = ['art', 'par', 'tab', 'zal']

export const allowsDocumentUnit = (
  parent: DocumentSectionAddress,
  address: DocumentSectionAddress,
) => {
  const kind = documentSectionSegment(address).kind

  return (
    allowsDocumentSectionChild(parent, kind) ||
    (isDocumentDivision(parent) && !address.includes('/') && independentUnits.includes(kind))
  )
}

export const SectionPosition = Schema.Int.check(Schema.isGreaterThan(0)).pipe(
  Schema.brand('SectionPosition'),
)

export type SectionPosition = typeof SectionPosition.Type
