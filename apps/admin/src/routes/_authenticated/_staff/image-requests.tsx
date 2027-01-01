import { contentVerifyPermission, hasPermission } from '@inzpro/domain/common/permission'
import { ImageStatus } from '@inzpro/domain/modules/learning-content/image-request'
import { imageRequestsQueryOptions } from '@inzpro/queries/modules/content-proposals/queries'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { ImageRequestsPage } from '~admin/features/content/ImageRequestsPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/image-requests')({
  validateSearch: Schema.toStandardSchemaV1(
    Schema.Struct({ status: Schema.optional(ImageStatus) }),
  ),
  beforeLoad: ({ context: { session } }) => {
    if (!hasPermission(session, contentVerifyPermission)) {
      throw redirect({ to: '/', replace: true })
    }
  },
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, deps }) => {
    void queryClient
      .query(
        imageRequestsQueryOptions(apiHttpClient, session.user.id, {
          params: { status: deps.status ?? 'proposed' },
        }),
      )
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['images.title']() }) }),
  staticData: { backLabel: m['images.title'] },
  component: ImageRequestsPage,
})
