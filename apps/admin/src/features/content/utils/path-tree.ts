import type { ContentPath } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { qualificationKindCodes } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { qualificationScopeCodes } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { Array as Arr, Number, Order } from 'effect'
import { m } from '~admin/paraglide/messages.js'

export type PathNode = {
  value: string
  label: string
  pathIds: Array<QualificationPathId>
  children?: Array<PathNode>
}

export const allPathsValue = 'all'

const rank = (codes: ReadonlyArray<string>, code: string) => {
  const index = codes.indexOf(code)

  return index === -1 ? codes.length : index
}

const byKind = Order.mapInput(Number.Order, (path: ContentPath) =>
  rank(qualificationKindCodes, path.kind.code),
)

const byScope = Order.mapInput(Number.Order, (path: ContentPath) =>
  rank(qualificationScopeCodes, path.scope.code),
)

const groups = (paths: ReadonlyArray<ContentPath>, key: (path: ContentPath) => string) =>
  Object.values(Arr.groupBy(paths, key))

const branch = (value: string, label: string, children: Array<PathNode>): PathNode => ({
  value,
  label,
  children,
  pathIds: children.flatMap(child => child.pathIds),
})

const leaf = (path: ContentPath): PathNode => ({
  value: path.id,
  label: path.scope.name,
  pathIds: [path.id],
})

const specializationLabel = ({ name, description }: ContentPath['specialization']) =>
  description === null ? name : `${name} (${description})`

export const toPathTree = (paths: ReadonlyArray<ContentPath>) =>
  branch(
    allPathsValue,
    m['content.allPaths'](),
    groups(paths, path => path.specialization.code).map(([first, ...rest]) => {
      const { code } = first.specialization

      return branch(
        `specialization:${code}`,
        specializationLabel(first.specialization),
        groups(Arr.sort([first, ...rest], byKind), path => path.kind.code).map(sameKind =>
          branch(
            `kind:${code}:${sameKind[0].kind.code}`,
            sameKind[0].kind.name,
            Arr.sort(sameKind, byScope).map(leaf),
          ),
        ),
      )
    }),
  )
