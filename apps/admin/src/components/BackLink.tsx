import { BackLink as SharedBackLink } from '@inzpro/ui/components/back-link'
import type { RegisteredRouter, UseLinkPropsOptions } from '@tanstack/react-router'
import { m } from '~admin/paraglide/messages.js'

type BackLinkProps<TTo extends string> = {
  fallback?: UseLinkPropsOptions<RegisteredRouter, string, TTo>
}

export function BackLink<const TTo extends string>({ fallback }: BackLinkProps<TTo>) {
  return (
    <SharedBackLink
      fallback={fallback}
      fallbackLabel={m['common.goBack']()}
    />
  )
}
