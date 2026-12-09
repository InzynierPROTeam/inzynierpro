import type { DocumentSection } from '@inzpro/api-contracts/modules/learning-content/responses'
import { isDocumentDivision } from '@inzpro/domain/modules/learning-content/document-section-address'
import { repealedSection } from '@inzpro/domain/modules/learning-content/document-section-status'
import { RichText } from '@inzpro/ui/components/rich-text'
import type React from 'react'
import { cx } from 'tailwind-variants'

import { isOutlineUnit, markerParts } from '../utils'

type UnitMarkerProps = { section: DocumentSection }

export const UnitMarker: React.FC<UnitMarkerProps> = ({ section }) => {
  const { before, index, after } = markerParts(section)

  return (
    <>
      {before}
      {index !== null && <sup>{index}</sup>}
      {after}
    </>
  )
}

type UnitContentProps = { section: DocumentSection }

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

type UnitRowProps = { section: DocumentSection; gutter?: React.ReactNode }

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
  section: DocumentSection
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

type UnitChildrenProps = { section: DocumentSection; children: React.ReactNode }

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
