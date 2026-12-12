import { createFileRoute, redirect } from '@tanstack/react-router'
import { Schema } from 'effect'
import { seo } from '~admin/config/app'
import { VerifyCodeSearch } from '~admin/features/auth/validation'
import { VerifyCodePage } from '~admin/features/auth/VerifyCodePage'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_notauthenticated/verify-code')({
  validateSearch: Schema.toStandardSchemaV1(VerifyCodeSearch),
  onError: () => {
    throw redirect({ to: '/sign-in', replace: true })
  },
  head: () => ({ meta: seo({ title: m['verifyCode.title']() }) }),
  component: VerifyCodePage,
})
