import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { seo } from '~admin/config/app'
import { SignInPage } from '~admin/features/auth/SignInPage'
import { SignInSearch } from '~admin/features/auth/validation'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_notauthenticated/sign-in')({
  validateSearch: Schema.toStandardSchemaV1(SignInSearch),
  head: () => ({ meta: seo({ title: m['signIn.title']() }) }),
  component: SignInPage,
})
