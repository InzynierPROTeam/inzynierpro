import type { DocumentSection } from '@inzpro/api-contracts/modules/learning-content/responses'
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
      className={cx('min-w-0 flex-1', section.status === 'repealed' && 'text-muted-foreground')}
    >
      <RichText
        content={section.content.content}
        assets={section.content.assets}
      />
    </div>
  )

type UnitRowProps = { section: DocumentSection }

export const UnitRow: React.FC<UnitRowProps> = ({ section }) => (
  <div className="flex gap-2">
    <span className="min-w-8 shrink-0 font-medium">
      <UnitMarker section={section} />
    </span>
    <UnitContent section={section} />
  </div>
)
