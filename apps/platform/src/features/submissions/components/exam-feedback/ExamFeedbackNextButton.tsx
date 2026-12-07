import { Button } from '@inzpro/ui/components/button'
import { LoaderCircle } from 'lucide-react'
import type React from 'react'

type ExamFeedbackNextButtonProps = {
  isSubmitting: boolean
  children: React.ReactNode
}

export const ExamFeedbackNextButton: React.FC<ExamFeedbackNextButtonProps> = ({
  isSubmitting,
  children,
}) => (
  <Button
    type="submit"
    className="w-full max-w-xs"
    disabled={isSubmitting}
  >
    {isSubmitting && <LoaderCircle className="animate-spin" />}
    {children}
  </Button>
)
