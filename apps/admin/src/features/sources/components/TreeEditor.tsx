import type { EditionTree } from '@inzpro/api-contracts/modules/learning-content/responses'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Button } from '@inzpro/ui/components/button'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Link, useNavigate } from '@tanstack/react-router'
import { useId, useState } from 'react'
import { CollapsibleCard } from '~admin/components/CollapsibleCard'
import { m } from '~admin/paraglide/messages.js'

import {
  previousUnitAddress,
  sectionLabel,
  sourceCount,
  treeEditorAnchor,
  warningKey,
} from '../utils'
import { editionRouteApi } from '../utils'
import { PreviousUnit } from './PreviousUnit'
import { UnitForm } from './UnitForm'
import { WarningLabel } from './WarningLabel'

type TreeEditorProps = { tree: typeof EditionTree.Type }

export const TreeEditor = ({ tree }: TreeEditorProps) => {
  const id = useId()
  const params = editionRouteApi.useParams()
  const navigate = useNavigate()
  const [address, setAddress] = useState('')
  const [editing, setEditing] = useState<DocumentSectionAddress | null>(null)
  const selected = tree.sections.find(row => row.address === address)

  const unit = tree.sections.find(row => row.address === editing)
  const siblings = unit ? tree.sections.filter(row => row.parentAddress === unit.parentAddress) : []
  const previousAddress = unit ? previousUnitAddress(unit.address, tree.relocations) : undefined

  const openWarning = (target: DocumentSectionAddress | null) => {
    if (!target) {
      return
    }

    if (tree.sections.some(row => row.address === target)) {
      setEditing(target)

      return
    }

    void navigate({
      to: '/sources/editions/$editionId/units/add',
      params,
      search: { address: target },
    })
  }

  const close = () => {
    setEditing(null)
    setAddress('')
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {tree.warnings.length > 0 && (
        <CollapsibleCard
          id={treeEditorAnchor}
          className="scroll-mt-24"
          title={m['sources.eliWarnings']({ count: sourceCount(tree.warnings.length) })}
        >
          <ul className="flex flex-col gap-2">
            {tree.warnings.map(item => (
              <li key={warningKey(item)}>
                <WarningLabel warning={item} />
                {item.address && (
                  <Button
                    type="button"
                    variant="link"
                    disabled={editing !== null}
                    onClick={() => openWarning(item.address)}
                  >
                    {sectionLabel(item.address)}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </CollapsibleCard>
      )}
      {editing === null ? (
        <div className="flex flex-wrap items-end gap-3">
          {tree.sections.length > 0 && (
            <>
              <Field className="min-w-0 flex-1 basis-52">
                <FieldLabel htmlFor={id}>{m['sources.chooseUnit']()}</FieldLabel>
                <Input
                  id={id}
                  list="edition-units"
                  value={address}
                  onChange={event => setAddress(event.target.value)}
                />
              </Field>
              <datalist id="edition-units">
                {tree.sections.map(row => (
                  <option
                    key={row.address}
                    value={row.address}
                  >
                    {row.title}
                  </option>
                ))}
              </datalist>
              <Button
                variant="outline"
                type="button"
                disabled={!selected}
                onClick={() => selected && setEditing(selected.address)}
              >
                {m['sources.editUnit']()}
              </Button>
            </>
          )}
          <Button
            variant="outline"
            render={
              <Link
                to="/sources/editions/$editionId/units/add"
                params={params}
              />
            }
          >
            {m['sources.addUnit']()}
          </Button>
          <Button
            variant="outline"
            render={
              <Link
                to="/sources/editions/$editionId/relocations/add"
                params={params}
              />
            }
          >
            {m['sources.recordMove']()}
          </Button>
        </div>
      ) : (
        <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          {!unit ? (
            <Button
              variant="outline"
              onClick={close}
            >
              {m['common.cancel']()}
            </Button>
          ) : (
            <UnitForm
              initialAddress={editing}
              unit={unit}
              position={siblings.indexOf(unit) + 1}
              warnings={tree.warnings}
              close={close}
            />
          )}
          {tree.previousEditionId && previousAddress && (
            <PreviousUnit
              editionId={tree.previousEditionId}
              address={previousAddress}
            />
          )}
        </div>
      )}
    </div>
  )
}
