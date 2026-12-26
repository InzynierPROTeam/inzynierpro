import type { ExamBlueprintPathPreview } from '@inzpro/api-contracts/modules/exam-blueprints/responses'
import type { ExamBlueprintId } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { cx } from 'tailwind-variants'
import { m } from '~admin/paraglide/messages.js'

import { assignExamBlueprint } from '../actions'
import { useInvalidateBlueprints } from '../hooks/useInvalidateBlueprints'
import { refusalTitle, violationNames } from '../utils'

type BlueprintPathAvailabilityProps = {
  blueprintId: ExamBlueprintId
  pathId: QualificationPathId
  assigned: boolean
  preview: ExamBlueprintPathPreview
}

export const BlueprintPathAvailability = ({
  blueprintId,
  pathId,
  assigned,
  preview,
}: BlueprintPathAvailabilityProps) => {
  const invalidate = useInvalidateBlueprints()
  const mutation = useMutation({ mutationFn: assignExamBlueprint, onSuccess: invalidate })

  const assign = () =>
    void toast.promise(mutation.mutateAsync({ params: { blueprintId, pathId } }), {
      loading: { title: m['mockExamBlueprints.saving']() },
      success: { title: m['mockExamBlueprints.assigned']() },
      error: (error: Parameters<typeof refusalTitle>[0]) => ({ title: refusalTitle(error) }),
    })

  return (
    <>
      <ul className="flex flex-col divide-y rounded-md border px-3 text-sm">
        {preview.sections.map(section => (
          <li
            key={section.position}
            className="flex min-w-0 flex-col py-2 wrap-anywhere"
          >
            <span className="font-medium">{section.name}</span>
            <span
              className={cx(
                section.availableQuestionCount < section.questionCount
                  ? 'text-destructive'
                  : 'text-muted-foreground',
              )}
            >
              {m['mockExamBlueprints.available']({
                available: section.availableQuestionCount,
                drawn: section.questionCount,
              })}
            </span>
          </li>
        ))}
      </ul>
      {preview.violation !== null && (
        <p
          role="alert"
          className="text-destructive text-sm"
        >
          {violationNames[preview.violation]()}
        </p>
      )}
      <Button
        type="button"
        variant="outline"
        className="self-start"
        disabled={assigned || preview.violation !== null || mutation.isPending}
        onClick={assign}
      >
        {assigned ? m['mockExamBlueprints.alreadyAssigned']() : m['mockExamBlueprints.assign']()}
      </Button>
    </>
  )
}
