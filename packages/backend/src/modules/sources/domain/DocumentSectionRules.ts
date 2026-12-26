import {
  DocumentSectionAddress,
  enclosingUnitAddress,
  allowsDocumentUnit,
  isCitableDocumentSection,
  SectionPosition,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import { Option, Schema } from 'effect'

import type { DocumentSection } from './ReferenceDocumentModel.js'

export const documentTree = (siblingOrderedSections: ReadonlyArray<DocumentSection>) => {
  const children = new Map<DocumentSectionAddress | null, Array<DocumentSection>>()

  for (const section of siblingOrderedSections) {
    const parent = Option.getOrNull(section.parentAddress)
    const siblings = children.get(parent)

    if (siblings === undefined) {
      children.set(parent, [section])
    } else {
      siblings.push(section)
    }
  }

  const unitWithDescendants = (section: DocumentSection): ReadonlyArray<DocumentSection> => [
    section,
    ...(children.get(section.address) ?? []).flatMap(unitWithDescendants),
  ]

  return { children, unitWithDescendants }
}

export const inDocumentOrder = (
  siblingOrderedSections: ReadonlyArray<DocumentSection>,
): ReadonlyArray<DocumentSection> => {
  const { children, unitWithDescendants } = documentTree(siblingOrderedSections)

  return (children.get(null) ?? []).flatMap(unitWithDescendants)
}

export const withSiblingPositions = <Section>(
  sections: ReadonlyArray<Section>,
  parentOf: (section: Section) => string | null,
): ReadonlyArray<Section & { readonly position: number }> => {
  const lastPositions = new Map<string | null, number>()

  return sections.map(section => {
    const parent = parentOf(section)
    const position = (lastPositions.get(parent) ?? 0) + 1

    lastPositions.set(parent, position)

    return { ...section, position }
  })
}

export const placeUnit = (
  sections: ReadonlyArray<DocumentSection>,
  original: Option.Option<DocumentSectionAddress>,
  unit: DocumentSection,
  position: SectionPosition,
) => {
  if (!isCitableDocumentSection(unit.address) && Option.isSome(unit.marker)) {
    return Option.none()
  }

  const parent = Option.getOrNull(unit.parentAddress)
  const enclosing = enclosingUnitAddress(unit.address)
  const container = sections.find(row => row.address === parent)

  if (Option.isSome(enclosing) && enclosing.value !== parent) {
    return Option.none()
  }

  if (parent !== null && (!container || !allowsDocumentUnit(container.address, unit.address))) {
    return Option.none()
  }

  const current = sections.find(row => Option.contains(original, row.address))

  if (Option.isSome(original) && !current) {
    return Option.none()
  }

  const branch = current ? documentTree(sections).unitWithDescendants(current) : []
  const moved = new Map<DocumentSectionAddress, DocumentSectionAddress>()
  const descendants: DocumentSection[] = []

  if (current) {
    moved.set(current.address, unit.address)
  }

  for (const child of branch.slice(1)) {
    const oldParent = Option.getOrUndefined(child.parentAddress)
    const nextParent = oldParent && moved.get(oldParent)

    if (!oldParent || !nextParent) {
      return Option.none()
    }

    const address = child.address.startsWith(oldParent + '/')
      ? nextParent + child.address.slice(oldParent.length)
      : child.address

    if (!Schema.is(DocumentSectionAddress)(address) || !allowsDocumentUnit(nextParent, address)) {
      return Option.none()
    }

    moved.set(child.address, address)
    descendants.push({ ...child, address, parentAddress: Option.some(nextParent) })
  }

  if (parent !== null && moved.has(parent)) {
    return Option.none()
  }

  const remaining = sections.filter(row => !moved.has(row.address))
  const siblings = remaining.filter(row => Option.getOrNull(row.parentAddress) === parent)

  if (position > siblings.length + 1) {
    return Option.none()
  }

  const before = siblings[position - 1]
  remaining.splice(before ? remaining.indexOf(before) : remaining.length, 0, unit)
  const result = [...remaining, ...descendants]

  if (new Set(result.map(row => row.address)).size !== result.length) {
    return Option.none()
  }

  return Option.some({ sections: inDocumentOrder(result), moved })
}

export const positionSections = (sections: ReadonlyArray<DocumentSection>) =>
  withSiblingPositions(sections, section => Option.getOrNull(section.parentAddress)).map(
    section => ({ ...section, position: SectionPosition.make(section.position) }),
  )
