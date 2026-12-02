import type { UserExamGoal } from '@inzpro/api-contracts/modules/preparation/responses'
import { examPartValues, type ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { Field, FieldLabel, FieldLegend, FieldSet } from '@inzpro/ui/components/field'
import { RadioGroup, RadioGroupItem } from '@inzpro/ui/components/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import type React from 'react'

import type { RecalledQuestionSetFormApi } from '../../hooks/useRecalledQuestionSetForm'
import { examPartLabels, recalledQuestionSetExamDate } from '../../utils'

type RecalledExamSessionFieldsProps = {
  form: RecalledQuestionSetFormApi
  sessions: ReadonlyArray<UserExamGoal>
  disabled: boolean
}

export const RecalledExamSessionFields: React.FC<RecalledExamSessionFieldsProps> = ({
  form,
  sessions,
  disabled,
}) => {
  const updateExamDate = (examPart: ExamPart, examSessionId: string) => {
    const goal = sessions.find(candidate => candidate.examSessionId === examSessionId)

    form.setFieldValue(
      'examDate',
      goal === undefined ? null : recalledQuestionSetExamDate(examPart, goal),
    )
  }

  const changeExamPart = (examPart: ExamPart) => {
    form.setFieldValue('examPart', examPart)
    updateExamDate(examPart, form.getFieldValue('examSessionId'))
  }

  const changeSession = (examSessionId: string | null) => {
    if (examSessionId === null) {
      return
    }

    form.setFieldValue('examSessionId', examSessionId)
    updateExamDate(form.getFieldValue('examPart'), examSessionId)
  }

  return (
    <>
      <form.Field name="examPart">
        {field => (
          <FieldSet>
            <FieldLegend
              id="recalled-set-part"
              variant="label"
            >
              Część egzaminu
            </FieldLegend>
            <RadioGroup
              aria-labelledby="recalled-set-part"
              value={field.state.value}
              onValueChange={changeExamPart}
              disabled={disabled}
            >
              {examPartValues.map(part => (
                <Field
                  key={part}
                  orientation="horizontal"
                >
                  <RadioGroupItem
                    id={`recalled-set-part-${part}`}
                    value={part}
                  />
                  <FieldLabel htmlFor={`recalled-set-part-${part}`}>
                    {examPartLabels[part]}
                  </FieldLabel>
                </Field>
              ))}
            </RadioGroup>
          </FieldSet>
        )}
      </form.Field>
      <form.Field name="examSessionId">
        {field => (
          <Field>
            <FieldLabel htmlFor="recalled-set-session">Sesja egzaminacyjna</FieldLabel>
            <Select
              items={sessions.map(goal => ({ value: goal.examSessionId, label: goal.sessionName }))}
              value={field.state.value}
              onValueChange={changeSession}
              disabled={disabled}
            >
              <SelectTrigger
                id="recalled-set-session"
                className="w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sessions.map(goal => (
                  <SelectItem
                    key={goal.examSessionId}
                    value={goal.examSessionId}
                  >
                    {goal.sessionName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
      </form.Field>
    </>
  )
}
