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
import { FieldError, Field, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Textarea } from '@inzpro/ui/components/textarea'
import { Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import { CollapsibleCard } from '~admin/components/CollapsibleCard'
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
  const id = useId()
  const [open, setOpen] = useState(item.title === '')
  const change = (fields: Partial<InterpretationItem>) => onChange({ ...item, ...fields })
  const expanded = open || problem !== undefined

  return (
    <CollapsibleCard
      role="group"
      aria-label={item.title || m['syllabi.newItem']()}
      open={expanded}
      onOpenChange={setOpen}
      title={
        <>
          {item.title || m['syllabi.newItem']()}
          {item.problems.length > 0 && !item.verified && (
            <Badge variant="destructive">{m['syllabi.toVerify']()}</Badge>
          )}
        </>
      }
      aside={
        <BuildStatus
          item={item}
          listed={listed}
        />
      }
    >
      {problem && <FieldError>{problem}</FieldError>}
      {item.problems.length > 0 && (
        <ReadingProblems
          item={item}
          onVerify={verified => change({ verified })}
        />
      )}
      <Field>
        <FieldLabel htmlFor={`${id}-itemTitle`}>{m['syllabi.itemTitle']()}</FieldLabel>
        <Input
          id={`${id}-itemTitle`}
          value={item.title}
          onChange={event => change({ title: event.target.value })}
        />
      </Field>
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
            <Field>
              <FieldLabel htmlFor={`${id}-provisions`}>{m['syllabi.provisions']()}</FieldLabel>
              <Textarea
                id={`${id}-provisions`}
                value={item.provisions}
                placeholder={m['syllabi.provisionsExample']()}
                onChange={event => change({ provisions: event.target.value })}
              />
            </Field>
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
      <Field>
        <FieldLabel htmlFor={`${id}-partialScope`}>{m['syllabi.partialScope']()}</FieldLabel>
        <Input
          id={`${id}-partialScope`}
          value={item.partialScope}
          onChange={event => change({ partialScope: event.target.value })}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-coveredUnits`}>{m['syllabi.coveredUnits']()}</FieldLabel>
        <Textarea
          id={`${id}-coveredUnits`}
          value={item.coveredUnits}
          placeholder={m['syllabi.coveredUnitsExample']()}
          onChange={event => change({ coveredUnits: event.target.value })}
        />
      </Field>
      <Button
        type="button"
        variant="outline"
        className="self-start"
        onClick={onRemove}
      >
        <Trash2 />
        {m['syllabi.removeItem']()}
      </Button>
    </CollapsibleCard>
  )
}
