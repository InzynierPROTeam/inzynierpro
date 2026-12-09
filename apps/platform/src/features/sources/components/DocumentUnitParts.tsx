import type { DocumentSection } from '@inzpro/api-contracts/modules/learning-content/responses'
import { repealedSection } from '@inzpro/domain/modules/learning-content/document-section-status'
import { RichText } from '@inzpro/ui/components/rich-text'
import type React from 'react'
import { cx } from 'tailwind-variants'

import { markerParts } from '../utils'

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
        'min-w-0 flex-1',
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

export const UnitGutter: React.FC<UnitGutterProps> = ({ className, children }) => (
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

export const UnitRow: React.FC<UnitRowProps> = ({ section, gutter }) => (
  <div className={cx('flex gap-2', section.status === repealedSection && 'text-muted-foreground')}>
    {gutter}
    <span className="min-w-8 shrink-0 font-medium">
      <UnitMarker section={section} />
    </span>
    <UnitContent section={section} />
  </div>
)
