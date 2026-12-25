import { Button } from '@inzpro/ui/components/button'
import { type QueryKey, useIsFetching } from '@tanstack/react-query'
import type React from 'react'

type PreviewStartButtonProps = React.ComponentProps<typeof Button> & {
  previewQueryKey: QueryKey
}

export const PreviewStartButton: React.FC<PreviewStartButtonProps> = ({
  previewQueryKey,
  disabled,
  ...props
}) => {
  const refreshingCount = useIsFetching({ queryKey: previewQueryKey })

  return (
    <Button
      {...props}
      disabled={disabled || refreshingCount > 0}
    />
  )
}
