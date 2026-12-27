import type {
  WorkRecall,
  CatalogueQuestion,
} from '@inzpro/api-contracts/modules/work-items/responses'
import { Button } from '@inzpro/ui/components/button'
import { ButtonGroup } from '@inzpro/ui/components/button-group'
import { Field, FieldTitle } from '@inzpro/ui/components/field'
import { useId } from 'react'
import { ActionDialog } from '~admin/components/ActionDialog'
import { m } from '~admin/paraglide/messages.js'

import { useAssessRecallMutation } from '../hooks/useAssessRecallMutation'
import { showWorkProgress, detailRoute, label } from '../utils'
import { QuestionPicker } from './QuestionPicker'

type AssessmentControlsProps = { recall: WorkRecall }

export const AssessmentControls = ({ recall }: AssessmentControlsProps) => {
  const titleId = useId()
  const params = detailRoute.useParams()
  const mutation = useAssessRecallMutation()
  const { sourceId, position } = recall

  const assess = (assessment: 'candidate' | 'unusable') =>
    showWorkProgress(
      mutation.mutateAsync({
        params,
        payload: { sourceId, position, assessment, questionId: null },
      }),
    )

  const markDuplicate = (question: CatalogueQuestion, close: VoidFunction) => {
    showWorkProgress(
      mutation.mutateAsync(
        {
          params,
          payload: { sourceId, position, assessment: 'duplicate', questionId: question.id },
        },
        { onSuccess: close },
      ),
    )
  }

  return (
    <Field className="gap-2">
      <FieldTitle id={titleId}>{m['work.assessQuestion']()}</FieldTitle>
      <ButtonGroup
        aria-labelledby={titleId}
        className="max-w-full *:data-[slot=button]:px-2 *:data-[slot=button]:text-xs sm:*:data-[slot=button]:px-3 sm:*:data-[slot=button]:text-sm"
      >
        {(['candidate', 'unusable'] as const).map(assessment => (
          <Button
            key={assessment}
            variant="outline"
            disabled={mutation.isPending || assessment === recall.assessment}
            onClick={() => assess(assessment)}
          >
            {label(assessment)}
          </Button>
        ))}
        <ActionDialog
          title={m['work.duplicate']()}
          description={m['work.search']()}
        >
          {close => <QuestionPicker onSelect={question => markDuplicate(question, close)} />}
        </ActionDialog>
      </ButtonGroup>
    </Field>
  )
}
