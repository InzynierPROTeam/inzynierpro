import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Button } from '@inzpro/ui/components/button'

import { oralQuestionRoute } from '../../utils/routes'

type CompareOralRevisionButtonProps = React.PropsWithChildren<{
  side: 'left' | 'right'
  revisionId: OralRevisionId
}>

export const CompareOralRevisionButton: React.FC<CompareOralRevisionButtonProps> = ({
  side,
  revisionId,
  children,
}) => {
  const isSelected = oralQuestionRoute.useSearch({
    select: search => search[side] === revisionId,
  })

  const navigate = oralQuestionRoute.useNavigate()

  const compare = () =>
    void navigate({
      search: previous => ({ ...previous, [side]: revisionId }),
      resetScroll: false,
      replace: true,
    })

  return (
    <Button
      variant={isSelected ? 'secondary' : 'outline'}
      size="sm"
      aria-pressed={isSelected}
      onClick={compare}
    >
      {children}
    </Button>
  )
}
