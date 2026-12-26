import { SyllabusInterpretationPayload } from '@inzpro/api-contracts/modules/syllabi/requests'
import type {
  SyllabusEditionDetails,
  SyllabusOptions,
} from '@inzpro/api-contracts/modules/syllabi/responses'
import { readCitation } from '@inzpro/domain/modules/learning-content/eli-identifier'
import {
  actSyllabusItem,
  documentSyllabusItem,
  listedAmendmentMode,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { Alert, AlertDescription } from '@inzpro/ui/components/alert'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { formatDate } from '@inzpro/utils/date'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { Option, Schema } from 'effect'
import { FileSearch, Plus } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'

import { readSyllabusEdition, saveSyllabusInterpretation } from '../actions'
import { useInvalidateSyllabi } from '../hooks/useInvalidateSyllabi'
import {
  areCoveredUnits,
  emptyItem,
  readProvisions,
  toItem,
  toItemPayload,
  toProposedItem,
  type InterpretationItem,
} from '../lib/interpretation'
import { SyllabusItemFields } from './SyllabusItemFields'

const itemProblem = (item: InterpretationItem) => {
  if (item.title.trim() === '') {
    return m['syllabi.titleRequired']()
  }

  if (item.kind === actSyllabusItem && Option.isNone(readCitation(item.citation))) {
    return m['syllabi.citationInvalid']()
  }

  if (
    item.kind === actSyllabusItem &&
    item.mode === listedAmendmentMode &&
    Option.isNone(readProvisions(item.provisions))
  ) {
    return m['syllabi.provisionsInvalid']()
  }

  if (item.kind === documentSyllabusItem && item.documentId === '') {
    return m['syllabi.documentRequired']()
  }

  if (item.paths.length === 0) {
    return m['syllabi.pathsRequired']()
  }

  if (!areCoveredUnits(item.coveredUnits)) {
    return m['syllabi.coveredUnitsInvalid']()
  }

  return item.problems.length > 0 && !item.verified ? m['syllabi.unverified']() : undefined
}

const validateItem = ({ value }: { value: InterpretationItem }) => itemProblem(value)

type InterpretationFormProps = {
  details: SyllabusEditionDetails
  paths: SyllabusOptions['paths']
}

export const InterpretationForm = ({ details, paths }: InterpretationFormProps) => {
  const invalidate = useInvalidateSyllabi()

  const mutation = useMutation({
    mutationFn: saveSyllabusInterpretation,
    onSuccess: invalidate,
  })

  const reading = useMutation({ mutationFn: readSyllabusEdition })

  const readStateDate = reading.data?.stateDate

  const readDate = readStateDate ? formatDate(readStateDate, undefined, getLocale()) : undefined

  const editionDate = formatDate(details.edition.stateDate, undefined, getLocale())

  const listed = details.interpretation?.items ?? []

  const form = useForm({
    defaultValues: { items: listed.map(toItem) },
    validationLogic: revalidateLogic(),
    onSubmitInvalid: () => toast.error({ title: m['syllabi.invalidItems']() }),
    onSubmit: ({ value }) => {
      const payload = Schema.decodeSync(SyllabusInterpretationPayload)({
        items: value.items.map(toItemPayload),
      })

      void toast.promise(
        mutation.mutateAsync({ params: { editionId: details.edition.id }, payload }),
        {
          loading: { title: m['syllabi.saving']() },
          success: { title: m['syllabi.saved']() },
          error: { title: m['syllabi.error']() },
        },
      )
    },
  })

  const readFile = () => {
    void toast.promise(
      reading.mutateAsync({ params: { editionId: details.edition.id } }).then(proposal => {
        form.setFieldValue('items', proposal.items.map(toProposedItem))
      }),
      {
        loading: { title: m['syllabi.reading']() },
        success: { title: m['syllabi.read']() },
        error: { title: m['syllabi.readError']() },
      },
    )
  }

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex min-w-0 flex-col gap-4"
    >
      {readDate !== undefined && readDate !== editionDate && (
        <Alert>
          <AlertDescription>{m['syllabi.stateDateMismatch']({ date: readDate })}</AlertDescription>
        </Alert>
      )}
      <form.Field
        name="items"
        mode="array"
      >
        {items => (
          <>
            {items.state.value.map((item, index) => (
              <form.Field
                key={item.key}
                name={`items[${index}]`}
                validators={{ onDynamic: validateItem }}
              >
                {field => (
                  <SyllabusItemFields
                    item={field.state.value}
                    problem={field.state.meta.errors[0]}
                    paths={paths}
                    listed={listed}
                    onChange={field.handleChange}
                    onRemove={() => items.removeValue(index)}
                  />
                )}
              </form.Field>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => items.pushValue(emptyItem())}
              >
                <Plus />
                {m['syllabi.addItem']()}
              </Button>
              {items.state.value.length === 0 && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={reading.isPending}
                  onClick={readFile}
                >
                  <FileSearch />
                  {m['syllabi.readFile']()}
                </Button>
              )}
              <Button
                type="submit"
                disabled={mutation.isPending}
              >
                {m['syllabi.saveInterpretation']()}
              </Button>
            </div>
          </>
        )}
      </form.Field>
    </form>
  )
}
