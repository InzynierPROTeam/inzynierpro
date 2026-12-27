import type { ChangeGoalError } from '@inzpro/api-client/modules/preparation'
import { POLAND_TIME_ZONE } from '@inzpro/config/localization'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Button } from '@inzpro/ui/components/button'
import { DatePicker } from '@inzpro/ui/components/date-picker'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { Field, FieldError } from '@inzpro/ui/components/field'
import { toast } from '@inzpro/ui/components/toast'
import { addWarsawDays, pickedDayToUtcIsoDateTime, toPickerDate } from '@inzpro/utils/date'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Predicate, Schema } from 'effect'
import { constVoid } from 'effect/Function'
import type React from 'react'
import { useState } from 'react'
import { useChangeExamGoalMutation } from '~platform/features/examPaths/hooks/useChangeExamGoalMutation'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

const oralExamWindowDays = 365

const oralExamDateSchema = Schema.Struct({
  oralExamDate: Schema.String.check(
    Schema.makeFilter(Schema.is(UtcIsoDateTime), { message: 'Wybierz dzień egzaminu ustnego.' }),
  ),
})

type OralExamDateChange = { oralExamDate: UtcIsoDateTime | null }

const oralExamDateErrorMessage = (error: ChangeGoalError | Error) =>
  Predicate.isTagged(error, 'GoalConflict')
    ? 'Twój cel zmienił się w międzyczasie. Sprawdź termin i zapisz ponownie.'
    : 'Nie udało się zapisać terminu. Spróbuj ponownie.'

type OralExamDateDialogProps = { trigger: React.ReactElement }

export const OralExamDateDialog: React.FC<OralExamDateDialogProps> = ({ trigger }) => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()
  const [open, setOpen] = useState(false)

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Twój termin egzaminu ustnego</DialogTitle>
          <DialogDescription>
            Izba wyznacza termin części ustnej każdemu kandydatowi indywidualnie. Wpisz dzień z
            zawiadomienia, a plan nauki ustnej dopasuje się do niego.
          </DialogDescription>
        </DialogHeader>
        <OralExamDateForm
          key={selectedPath.goal.version}
          onSaved={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

type OralExamDateFormProps = { onSaved: () => void }

const OralExamDateForm = ({ onSaved }: OralExamDateFormProps) => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()
  const { mutateAsync } = useChangeExamGoalMutation(session.user.id)
  const { goal } = selectedPath

  const save = ({ oralExamDate }: OralExamDateChange) =>
    toast
      .promise(
        mutateAsync({
          params: { qualificationPathId: selectedPath.id },
          payload: {
            examSessionId: goal.examSessionId,
            oralExamDate,
            expectedVersion: goal.version,
          },
        }),
        {
          loading: { title: 'Zapisywanie terminu…' },
          success: {
            title:
              oralExamDate === null
                ? 'Termin egzaminu ustnego został usunięty.'
                : 'Termin egzaminu ustnego został zapisany.',
          },
          error: (error: ChangeGoalError | Error) => ({
            title: oralExamDateErrorMessage(error),
          }),
        },
      )
      .then(onSaved, constVoid)

  const form = useForm({
    defaultValues: { oralExamDate: goal.oralExamDate ?? '' },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(oralExamDateSchema) },
    onSubmit: ({ value }) => save({ oralExamDate: UtcIsoDateTime.make(value.oralExamDate) }),
  })

  const clearOralExamDate = () => save({ oralExamDate: null })

  const firstDay = toPickerDate(goal.writtenAt)
  const lastDay = toPickerDate(addWarsawDays(goal.writtenAt, oralExamWindowDays))

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      className="flex flex-col gap-6"
      noValidate
      onSubmit={submitForm}
    >
      <form.Field name="oralExamDate">
        {field => {
          const invalid = field.state.meta.isTouched && !field.state.meta.isValid

          return (
            <Field data-invalid={invalid}>
              <DatePicker
                aria-label="Dzień egzaminu ustnego"
                placeholder="Wybierz dzień"
                invalid={invalid}
                timeZone={POLAND_TIME_ZONE}
                value={field.state.value === '' ? null : toPickerDate(field.state.value)}
                onChange={date => field.handleChange(pickedDayToUtcIsoDateTime(date))}
                onBlur={field.handleBlur}
                startMonth={firstDay}
                endMonth={lastDay}
                disabled={{ before: firstDay, after: lastDay }}
              />
              {invalid && <FieldError errors={field.state.meta.errors} />}
            </Field>
          )
        }}
      </form.Field>
      <DialogFooter>
        <Button
          type="button"
          variant="ghost"
          disabled={goal.oralExamDate === null}
          onClick={clearOralExamDate}
        >
          Usuń termin
        </Button>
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
        <Button type="submit">Zapisz termin</Button>
      </DialogFooter>
    </form>
  )
}
