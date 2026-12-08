import type { StudySessionId } from '@inzpro/domain/modules/learning/study-session'
import { Button } from '@inzpro/ui/components/button'
import { Link } from '@tanstack/react-router'
import type React from 'react'

type SessionSummaryLinkProps = {
  sessionId: StudySessionId
  className?: string
}

export const SessionSummaryLink: React.FC<SessionSummaryLinkProps> = ({ sessionId, className }) => (
  <Button
    variant="link"
    size="empty"
    className={className}
    nativeButton={false}
    render={
      <Link
        to="/pisemny/sesja/$sessionId/podsumowanie"
        params={{ sessionId }}
      />
    }
  >
    Zobacz podsumowanie
  </Button>
)
