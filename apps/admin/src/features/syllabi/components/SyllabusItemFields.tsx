import type {
  SyllabusListedItem,
  SyllabusOptions,
} from '@inzpro/api-contracts/modules/syllabi/responses'
import {
  actSyllabusItem,
  amendmentModes,
  listedAmendmentMode,
  syllabusItemKinds,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { Badge } from '@inzpro/ui/components/badge'
import { Button } from '@inzpro/ui/components/button'
import { FieldError } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Label } from '@inzpro/ui/components/label'
import { Textarea } from '@inzpro/ui/components/textarea'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { SelectField } from '~admin/components/SelectField'
import { m } from '~admin/paraglide/messages.js'

import type { InterpretationItem } from '../lib/interpretation'
import { amendmentModeNames, itemKindNames } from '../utils'
import { BuildStatus } from './BuildStatus'
import { CitationField } from './CitationField'
import { DocumentField } from './DocumentField'
import { PathsField } from './PathsField'
import { ReadingProblems } from './ReadingProblems'

type SyllabusItemFieldsProps = {
  item: InterpretationItem
  problem: string | undefined
  paths: SyllabusOptions['paths']
  listed: ReadonlyArray<SyllabusListedItem>
  onChange: (item: InterpretationItem) => void
  onRemove: () => void
}

export const SyllabusItemFields = ({
  item,
  problem,
  paths,
  listed,
  onChange,
  onRemove,
}: SyllabusItemFieldsProps) => {
  const [open, setOpen] = useState(item.title === '')
  const change = (fields: Partial<InterpretationItem>) => onChange({ ...item, ...fields })
  const expanded = open || problem !== undefined

  return (
    <details
      open={expanded}
      onToggle={event => setOpen(event.currentTarget.open)}
      className="min-w-0 rounded-md border p-3"
    >
      <summary className="cursor-pointer font-medium wrap-anywhere">
        {item.title || m['syllabi.newItem']()}
        {item.problems.length > 0 && !item.verified && (
          <Badge
            variant="destructive"
            className="ms-2"
          >
            {m['syllabi.toVerify']()}
          </Badge>
        )}
        <BuildStatus
          item={item}
          listed={listed}
        />
      </summary>
      {expanded && (
        <div className="mt-3 flex min-w-0 flex-col gap-4">
          {problem && <FieldError>{problem}</FieldError>}
          {item.problems.length > 0 && (
            <ReadingProblems
              item={item}
              onVerify={verified => change({ verified })}
            />
          )}
          <Label className="flex-col items-start">
            {m['syllabi.itemTitle']()}
            <Input
              value={item.title}
              onChange={event => change({ title: event.target.value })}
            />
          </Label>
          <SelectField
            label={m['syllabi.itemKind']()}
            value={item.kind}
            items={syllabusItemKinds.map(item => ({ value: item, label: itemKindNames[item]() }))}
            onChange={kind => change({ kind })}
          />
          {item.kind === actSyllabusItem ? (
            <>
              <CitationField
                value={item.citation}
                onChange={citation => change({ citation })}
              />
              <SelectField
                label={m['syllabi.amendments']()}
                value={item.mode}
                items={amendmentModes.map(item => ({
                  value: item,
                  label: amendmentModeNames[item](),
                }))}
                onChange={mode => change({ mode })}
              />
              {item.mode === listedAmendmentMode && (
                <Label className="flex-col items-start">
                  {m['syllabi.provisions']()}
                  <Textarea
                    value={item.provisions}
                    placeholder={m['syllabi.provisionsExample']()}
                    onChange={event => change({ provisions: event.target.value })}
                  />
                </Label>
              )}
            </>
          ) : (
            <DocumentField
              documentId={item.documentId}
              onChange={documentId => change({ documentId })}
            />
          )}
          <PathsField
            paths={paths}
            selected={item.paths}
            onChange={selected => change({ paths: selected })}
          />
          <Label className="flex-col items-start">
            {m['syllabi.partialScope']()}
            <Input
              value={item.partialScope}
              onChange={event => change({ partialScope: event.target.value })}
            />
          </Label>
          <Label className="flex-col items-start">
            {m['syllabi.coveredUnits']()}
            <Textarea
              value={item.coveredUnits}
              placeholder={m['syllabi.coveredUnitsExample']()}
              onChange={event => change({ coveredUnits: event.target.value })}
            />
          </Label>
          <Button
            type="button"
            variant="outline"
            className="self-start"
            onClick={onRemove}
          >
            <Trash2 />
            {m['syllabi.removeItem']()}
          </Button>
        </div>
      )}
    </details>
  )
}
