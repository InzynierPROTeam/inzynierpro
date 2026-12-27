import type { PublishExamBlueprintRequest } from '@inzpro/api-client/modules/admin-exam-blueprints'
import type {
  ExamBlueprintOptions,
  ManagedExamBlueprint,
} from '@inzpro/api-contracts/modules/exam-blueprints/responses'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  maxExamSectionNameLength,
  maxExamSections,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { Plus } from 'lucide-react'
import { requiredText } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

import { emptySection, toFormValue, toPayload } from '../lib/blueprint-form'
import { refusalTitle } from '../utils'
import { BlueprintNumberField } from './BlueprintNumberField'
import { BlueprintSectionFields } from './BlueprintSectionFields'

const positiveNumber = () =>
  Schema.String.check(
    Schema.isPattern(/^[1-9][0-9]{0,4}$/, { message: m['mockExamBlueprints.positiveNumber']() }),
  )

const blueprintFormSchema = () =>
  Schema.Struct({
    durationMinutes: positiveNumber(),
    passThreshold: positiveNumber(),
    sections: Schema.mutable(
      Schema.Array(
        Schema.Struct({
          key: Schema.Finite,
          name: requiredText(maxExamSectionNameLength, m['mockExamBlueprints.nameRequired']()),
          questionCount: positiveNumber(),
          documentIds: Schema.Array(ReferenceDocumentId),
        }),
      ),
    ),
  })

type BlueprintFormProps = {
  blueprint?: ManagedExamBlueprint
  documents: ExamBlueprintOptions['documents']
  pending: boolean
  publish: (payload: PublishExamBlueprintRequest['payload']) => Promise<void>
}

export const BlueprintForm = ({ blueprint, documents, pending, publish }: BlueprintFormProps) => {
  const form = useForm({
    defaultValues: toFormValue(blueprint),
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(Schema.toType(blueprintFormSchema())),
    },
    onSubmit: ({ value }) => {
      void toast.promise(publish(toPayload(value)), {
        loading: { title: m['mockExamBlueprints.saving']() },
        success: { title: m['mockExamBlueprints.published']() },
        error: (error: Parameters<typeof refusalTitle>[0]) => ({ title: refusalTitle(error) }),
      })
    },
  })

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex w-full max-w-2xl min-w-0 flex-col gap-4"
    >
      <div className="flex flex-wrap gap-4">
        <form.Field name="durationMinutes">
          {field => (
            <BlueprintNumberField
              label={m['mockExamBlueprints.duration']()}
              value={field.state.value}
              problem={field.state.meta.errors[0]?.message}
              onBlur={field.handleBlur}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
        <form.Field name="passThreshold">
          {field => (
            <BlueprintNumberField
              label={m['mockExamBlueprints.threshold']()}
              value={field.state.value}
              problem={field.state.meta.errors[0]?.message}
              onBlur={field.handleBlur}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
      </div>
      <form.Field
        name="sections"
        mode="array"
      >
        {sections => (
          <>
            {sections.state.value.map((section, index) => (
              <form.Field
                key={section.key}
                name={`sections[${index}]`}
              >
                {field => (
                  <form.Subscribe selector={state => state.errorMap.onDynamic}>
                    {problems => (
                      <BlueprintSectionFields
                        position={index + 1}
                        section={field.state.value}
                        nameProblem={problems?.[`sections[${index}].name`]?.[0]?.message}
                        countProblem={problems?.[`sections[${index}].questionCount`]?.[0]?.message}
                        documents={documents}
                        pathIds={blueprint?.pathIds ?? []}
                        onChange={field.handleChange}
                        onRemove={() => sections.removeValue(index)}
                      />
                    )}
                  </form.Subscribe>
                )}
              </form.Field>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={sections.state.value.length >= maxExamSections}
                onClick={() => sections.pushValue(emptySection())}
              >
                <Plus />
                {m['mockExamBlueprints.addSection']()}
              </Button>
              <Button
                type="submit"
                disabled={pending}
              >
                {m['mockExamBlueprints.publish']()}
              </Button>
            </div>
          </>
        )}
      </form.Field>
    </form>
  )
}
