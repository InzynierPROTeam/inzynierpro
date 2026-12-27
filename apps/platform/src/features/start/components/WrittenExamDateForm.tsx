import type { ChangeGoalError } from '@inzpro/api-client/modules/preparation'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Button } from '@inzpro/ui/components/button'
import { DialogClose, DialogFooter } from '@inzpro/ui/components/dialog'
import { Field, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Match, Predicate, Schema } from 'effect'
import type React from 'react'
import { useChangeExamGoalMutation } from '~platform/features/examPaths/hooks/useChangeExamGoalMutation'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { WrittenExamSessionSelect } from './WrittenExamSessionSelect'

const WrittenExamDateValues = Schema.Struct({
  examSessionId: ExamSessionId.annotate({ message: 'Wybierz sesję egzaminacyjną.' }),
})

type WrittenExamDateFormProps = { onSaved: () => void }

export const WrittenExamDateForm = ({ onSaved }: WrittenExamDateFormProps) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const mutation = useChangeExamGoalMutation(user.id)
  const { goal } = selectedPath

  const form = useForm({
    defaultValues: { examSessionId: '' },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(WrittenExamDateValues) },
    onSubmit: ({ value, formApi }) =>
      toast
        .promise(
          mutation.mutateAsync({
            params: { qualificationPathId: selectedPath.id },
            payload: {
              ...Schema.decodeSync(WrittenExamDateValues)(value),
              expectedVersion: goal.version,
              oralExamDate: null,
            },
          }),
          {
            loading: { title: 'Zapisywanie nowego terminu…' },
            success: { title: 'Zmieniono termin egzaminu pisemnego.' },
            error: (error: ChangeGoalError) => ({
              title: Match.value(error).pipe(
                Match.tag(
                  'GoalConflict',
                  () => 'Sesja zmieniła się w międzyczasie. Wybierz termin ponownie.',
                ),
                Match.tag(
                  'InvalidPathConfiguration',
                  () => 'Wybrana sesja jest już niedostępna. Wybierz inny termin.',
                ),
                Match.orElse(() => 'Nie udało się zmienić terminu. Spróbuj ponownie.'),
              ),
            }),
          },
        )
        .then(onSaved, (error: ChangeGoalError) => {
          if (Predicate.isTagged(error, 'InvalidPathConfiguration')) {
            formApi.reset()
          }
        }),
  })

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      className="flex flex-col gap-6"
      noValidate
      onSubmit={submit}
    >
      <form.Field name="examSessionId">
        {field => {
          const invalid = field.state.meta.isTouched && !field.state.meta.isValid

          return (
            <Field data-invalid={invalid}>
              <FieldLabel htmlFor="exam-session-date">Nowa sesja egzaminacyjna</FieldLabel>
              <WrittenExamSessionSelect
                value={field.state.value}
                onValueChange={field.handleChange}
                onBlur={field.handleBlur}
                disabled={mutation.isPending}
                invalid={invalid}
              />
              {invalid && <FieldError errors={field.state.meta.errors} />}
            </Field>
          )
        }}
      </form.Field>
      <DialogFooter>
        <DialogClose
          render={
            <Button
              type="button"
              variant="outline"
            />
          }
        >
          Anuluj
        </DialogClose>
        <form.Subscribe selector={state => state.values.examSessionId}>
          {value => (
            <Button
              type="submit"
              disabled={value === '' || mutation.isPending}
            >
              Zapisz termin
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  )
}
