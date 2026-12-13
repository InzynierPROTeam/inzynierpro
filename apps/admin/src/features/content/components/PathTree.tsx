import type { ContentPath } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Empty, EmptyDescription, EmptyHeader } from '@inzpro/ui/components/empty'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import {
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemCheckbox,
  TreeItemIndicator,
  TreeItemLabel,
  TreeItemRow,
} from '@inzpro/ui/components/tree'
import { m } from '~admin/paraglide/messages.js'

import { allPathsValue, type PathNode, toPathTree } from '../utils/path-tree'

type PathTreeProps = {
  paths: ReadonlyArray<ContentPath>
  value: ReadonlyArray<QualificationPathId>
  onValueChange: (value: Array<QualificationPathId>) => void
  disabled: boolean
}

export const PathTree: React.FC<PathTreeProps> = ({ paths, value, onValueChange, disabled }) => {
  if (paths.length === 0) {
    return <PathTreeEmpty />
  }

  const root = toPathTree(paths)
  const selected = new Set<string>(value)

  const change = (checked: ReadonlySet<string>) =>
    onValueChange(root.pathIds.filter(pathId => checked.has(pathId)))

  const toggleLeaf = (pathValue: string) => {
    if (disabled || !root.pathIds.some(pathId => pathId === pathValue)) {
      return
    }

    const next = new Set(selected)

    if (!next.delete(pathValue)) {
      next.add(pathValue)
    }

    change(next)
  }

  return (
    <Tree
      className="rounded-2xl border p-2"
      aria-label={m['content.paths']()}
      items={[root]}
      mode="none"
      checkable
      checked={[...value]}
      onCheckedChange={checked => change(new Set(checked))}
      onAction={toggleLeaf}
      defaultExpanded={[allPathsValue]}
      announcement={() => null}
      disabled={disabled}
    >
      <PathTreeItem
        node={root}
        selected={selected}
      />
    </Tree>
  )
}

type PathTreeItemProps = {
  node: PathNode
  selected: ReadonlySet<string>
}

const PathTreeItem: React.FC<PathTreeItemProps> = ({ node, selected }) => (
  <TreeItem value={node.value}>
    <TreeItemRow>
      <TreeItemIndicator />
      <TreeItemCheckbox />
      <TreeItemLabel>{node.label}</TreeItemLabel>
      {node.children && (
        <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
          {m['content.selectedCount']({
            count: node.pathIds.filter(pathId => selected.has(pathId)).length,
            total: node.pathIds.length,
          })}
        </span>
      )}
    </TreeItemRow>
    {node.children && (
      <TreeGroup>
        {node.children.map(child => (
          <PathTreeItem
            key={child.value}
            node={child}
            selected={selected}
          />
        ))}
      </TreeGroup>
    )}
  </TreeItem>
)

export const PathTreeSkeleton = () => (
  <div className="flex w-full flex-col rounded-2xl border p-2">
    <div className="flex min-h-9 items-center gap-2.5 px-2 py-1.5">
      <Skeleton className="size-4" />
      <Skeleton className="size-4 rounded-[5px]" />
      <Skeleton className="h-4 w-40" />
    </div>
    <div className="ms-4 flex flex-col border-s ps-2">
      {['first', 'second', 'third', 'fourth'].map(row => (
        <div
          key={row}
          className="flex min-h-9 items-center gap-2.5 px-2 py-1.5"
        >
          <Skeleton className="size-4" />
          <Skeleton className="size-4 rounded-[5px]" />
          <Skeleton className="h-4 w-56 max-w-full" />
        </div>
      ))}
    </div>
  </div>
)

const PathTreeEmpty = () => (
  <Empty className="rounded-2xl border p-4">
    <EmptyHeader>
      <EmptyDescription>{m['content.noPaths']()}</EmptyDescription>
    </EmptyHeader>
  </Empty>
)
