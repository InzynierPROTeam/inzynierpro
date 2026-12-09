import type {
  ReferenceExcerpt,
  ReferenceExcerptItem,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { excerptUnit } from '@inzpro/domain/modules/learning-content/question-reference'
import type React from 'react'
import { cx } from 'tailwind-variants'

import { isNumberedUnit } from '../utils'
import { UnitBody, UnitChildren, UnitContent } from './DocumentUnitParts'

type ExcerptTree = ReadonlyMap<DocumentSectionAddress | null, ReadonlyArray<ReferenceExcerptItem>>

const excerptTree = (items: ReadonlyArray<ReferenceExcerptItem>): ExcerptTree => {
  const tree = new Map<DocumentSectionAddress | null, Array<ReferenceExcerptItem>>()

  for (const item of items) {
    const parent = item.kind === excerptUnit ? item.section.parentAddress : item.parentAddress
    const siblings = tree.get(parent)

    if (siblings === undefined) {
      tree.set(parent, [item])
    } else {
      siblings.push(item)
    }
  }

  return tree
}

type ReferenceExcerptTextProps = {
  excerpt: ReferenceExcerpt
  citedAddress: DocumentSectionAddress | null
}

export const ReferenceExcerptText: React.FC<ReferenceExcerptTextProps> = ({
  excerpt,
  citedAddress,
}) => {
  const [root] = excerpt.items

  return root?.kind === excerptUnit ? (
    <ExcerptItem
      item={root}
      tree={excerptTree(excerpt.items)}
      emphasizedAddress={excerpt.includesSiblings ? citedAddress : null}
    />
  ) : null
}

type ExcerptItemProps = {
  item: ReferenceExcerptItem
  tree: ExcerptTree
  emphasizedAddress: DocumentSectionAddress | null
}

const ExcerptItem: React.FC<ExcerptItemProps> = ({ item, tree, emphasizedAddress }) => {
  if (item.kind !== excerptUnit) {
    return (
      <p className="text-muted-foreground">
        <span aria-hidden>[…]</span>
        <span className="sr-only">Pominięty fragment przepisu</span>
      </p>
    )
  }

  const { section } = item

  if (!isNumberedUnit(section)) {
    return <UnitContent section={section} />
  }

  const children = tree.get(section.address) ?? []

  return (
    <div
      className={cx(
        'flex flex-col gap-2',
        section.address === emphasizedAddress && 'font-semibold',
      )}
    >
      <UnitBody
        section={section}
        heading="h4"
      />
      {children.length > 0 && (
        <UnitChildren section={section}>
          {children.map((child, index) => (
            <ExcerptItem
              key={child.kind === excerptUnit ? child.section.address : `omission-${index}`}
              item={child}
              tree={tree}
              emphasizedAddress={emphasizedAddress}
            />
          ))}
        </UnitChildren>
      )}
    </div>
  )
}
