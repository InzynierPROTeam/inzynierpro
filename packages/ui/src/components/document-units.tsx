import {
  defaultDocumentSectionMarker,
  type DocumentSectionAddress,
  documentUnitLabel,
  isCitableDocumentSection,
  isDocumentDivision,
  isDocumentOutlineSection,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  type DocumentSectionStatus,
  repealedSection,
} from '@inzpro/domain/modules/learning-content/document-section-status'
import type { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Option } from 'effect'
import type * as React from 'react'
import { cn, cx } from 'tailwind-variants'

import { RichText } from './rich-text.js'

export type DocumentUnitData = {
  readonly address: DocumentSectionAddress
  readonly parentAddress: DocumentSectionAddress | null
  readonly title: string | null
  readonly marker: string | null
  readonly status: DocumentSectionStatus
  readonly content: {
    readonly content: AnyRichContent
    readonly assets: React.ComponentProps<typeof RichText>['assets']
  } | null
}

export type DocumentTree<Unit extends DocumentUnitData = DocumentUnitData> = ReadonlyMap<
  DocumentSectionAddress | null,
  ReadonlyArray<Unit>
>

export const documentTree = <Unit extends DocumentUnitData>(
  units: ReadonlyArray<Unit>,
): DocumentTree<Unit> => {
  const tree = new Map<DocumentSectionAddress | null, Array<Unit>>()

  for (const unit of units) {
    const siblings = tree.get(unit.parentAddress)

    if (siblings === undefined) {
      tree.set(unit.parentAddress, [unit])
    } else {
      siblings.push(unit)
    }
  }

  return tree
}

export const unitAnchor = (address: DocumentSectionAddress) => `jednostka-${address}`

export const scrollToUnit = (address: DocumentSectionAddress) => {
  const unit = document.getElementById(unitAnchor(address))

  unit?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  unit?.focus({ preventScroll: true })
}

export const isOutlineUnit = (section: DocumentUnitData) =>
  isDocumentOutlineSection(section.address)

export const isNumberedUnit = (section: DocumentUnitData) =>
  isCitableDocumentSection(section.address)

export const unitMarker = (section: DocumentUnitData) =>
  section.marker ??
  Option.getOrElse(defaultDocumentSectionMarker(section.address), () =>
    documentUnitLabel(section.address),
  )

const letterIndexedMarker = /^(.*?[0-9]+)([a-z]{1,3})([^0-9A-Za-z]*)$/

const markerParts = (section: DocumentUnitData) => {
  const marker = unitMarker(section)
  const [, before, index, after] = letterIndexedMarker.exec(marker) ?? []

  return index === undefined
    ? { before: marker, index: null, after: '' }
    : { before: before ?? '', index, after: after ?? '' }
}

type UnitMarkerProps = { section: DocumentUnitData }

const UnitMarker: React.FC<UnitMarkerProps> = ({ section }) => {
  const { before, index, after } = markerParts(section)

  return (
    <>
      {before}
      {index !== null && <sup>{index}</sup>}
      {after}
    </>
  )
}

type UnitContentProps = { section: DocumentUnitData }

export const UnitContent: React.FC<UnitContentProps> = ({ section }) =>
  section.content !== null && (
    <div
      data-status={section.status}
      className={cx(
        'min-w-0 flex-1 *:[--typeset-leading:1.6]',
        section.status === repealedSection && 'text-muted-foreground',
      )}
    >
      <RichText
        content={section.content.content}
        assets={section.content.assets}
      />
    </div>
  )

type UnitGutterProps = { className?: string; children: React.ReactNode }

const UnitGutter: React.FC<UnitGutterProps> = ({ className, children }) => (
  <div
    className={cx(
      'absolute end-full me-2.5 flex h-lh items-center max-md:me-2 max-sm:me-1',
      className,
    )}
  >
    {children}
  </div>
)

type UnitRowProps = { section: DocumentUnitData; gutter?: React.ReactNode }

const UnitRow: React.FC<UnitRowProps> = ({ section, gutter }) => (
  <div className={cx('flex gap-1', section.status === repealedSection && 'text-muted-foreground')}>
    {gutter !== undefined && (
      <UnitGutter className="typeset typeset-docs [--typeset-leading:1.6]">{gutter}</UnitGutter>
    )}
    <span className="min-w-5 shrink-0 font-medium">
      <UnitMarker section={section} />
    </span>
    <UnitContent section={section} />
  </div>
)

type UnitBodyProps = {
  section: DocumentUnitData
  heading: 'h2' | 'h3' | 'h4'
  gutter?: React.ReactNode
}

export const UnitBody: React.FC<UnitBodyProps> = ({ section, heading: Heading, gutter }) =>
  isOutlineUnit(section) ? (
    <>
      {gutter !== undefined && <UnitGutter className="text-lg">{gutter}</UnitGutter>}
      <Heading className="text-lg font-semibold">
        <UnitMarker section={section} />
        {section.title !== null && (
          <span className="text-muted-foreground block text-base font-medium">{section.title}</span>
        )}
      </Heading>
      <UnitContent section={section} />
    </>
  ) : (
    <UnitRow
      section={section}
      gutter={gutter}
    />
  )

type UnitChildrenProps = { section: DocumentUnitData; children: React.ReactNode }

export const UnitChildren: React.FC<UnitChildrenProps> = ({ section, children }) => (
  <div
    className={cx(
      'flex flex-col',
      isDocumentDivision(section.address) ? 'gap-5' : 'gap-2',
      !isOutlineUnit(section) && 'ps-6',
    )}
  >
    {children}
  </div>
)

const headingTags = ['h2', 'h3', 'h4'] as const

type UnitFrameProps = React.ComponentProps<'div'> & {
  'data-highlighted'?: boolean
  'data-covered'?: boolean
  'data-selectable'?: boolean
}

type DocumentUnitsProps<Unit extends DocumentUnitData> = {
  tree: DocumentTree<Unit>
  unitProps: (section: Unit) => UnitFrameProps
  gutter?: (section: Unit) => React.ReactNode
}

export const DocumentUnits = <Unit extends DocumentUnitData>({
  tree,
  unitProps,
  gutter,
}: DocumentUnitsProps<Unit>) =>
  (tree.get(null) ?? []).map(section => (
    <DocumentUnit
      key={section.address}
      section={section}
      tree={tree}
      unitProps={unitProps}
      gutter={gutter}
      depth={0}
    />
  ))

type DocumentUnitProps<Unit extends DocumentUnitData> = DocumentUnitsProps<Unit> & {
  section: Unit
  depth: number
}

const DocumentUnit = <Unit extends DocumentUnitData>({
  section,
  tree,
  unitProps,
  gutter,
  depth,
}: DocumentUnitProps<Unit>) => {
  if (!isNumberedUnit(section)) {
    return <UnitContent section={section} />
  }

  const children = tree.get(section.address) ?? []
  const { className, ...props } = unitProps(section)

  return (
    <div
      id={unitAnchor(section.address)}
      tabIndex={-1}
      className={cn(
        'ring-offset-background data-[highlighted=true]:bg-primary/10 data-[highlighted=true]:ring-primary/40 data-[covered=true]:border-primary/50 flex scroll-mt-32 flex-col gap-2 rounded-md outline-none data-[covered=true]:border-s-2 data-[covered=true]:ps-3 data-[highlighted=true]:ring-2 data-[highlighted=true]:ring-offset-4',
        className,
      )}
      {...props}
    >
      <UnitBody
        section={section}
        heading={headingTags[Math.min(depth, headingTags.length - 1)] ?? 'h4'}
        gutter={gutter?.(section)}
      />
      {children.length > 0 && (
        <UnitChildren section={section}>
          {children.map(child => (
            <DocumentUnit
              key={child.address}
              section={child}
              tree={tree}
              unitProps={unitProps}
              gutter={gutter}
              depth={depth + 1}
            />
          ))}
        </UnitChildren>
      )}
    </div>
  )
}
