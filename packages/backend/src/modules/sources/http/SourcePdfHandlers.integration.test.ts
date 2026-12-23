import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import { ContentUploadNotFound } from '@inzpro/api-contracts/modules/learning-content/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import {
  contentEditPermission,
  noTeamAccess,
  sourcesManagePermission,
  type UserAccess,
  workItemsHandlePermission,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import {
  ByteSize,
  ContentAssetId,
  maxPdfUploadSize,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect } from 'effect'
import { FetchHttpClient, HttpServer } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'

const unknownAssetId = ContentAssetId.make('0198a000-0000-7000-8000-0000000000ff')

const size = ByteSize.make(1024)

type Request = Effect.Effect<unknown, { readonly _tag: string }>

const sourceManager = staffVisitor({ role: staffRole, permissions: [sourcesManagePermission] })

integration('SourcePdfHandlers', shared => {
  shared.layer(onTestDatabase(staffModule))(it => {
    it.effect('refuses a visitor who is not signed in on every endpoint', () =>
      Effect.gen(function* () {
        const httpServer = yield* HttpServer.HttpServer

        const client = yield* HttpApiClient.make(Api, {
          baseUrl: HttpServer.formatAddress(httpServer.address),
        }).pipe(Effect.provide(FetchHttpClient.layer))

        const requests: ReadonlyArray<Request> = [
          client.AdminSourcePdfs.RequestSourcePdf({ payload: { size } }),
          client.AdminSourcePdfs.ConfirmSourcePdf({ params: { assetId: unknownAssetId } }),
        ]

        expect(requests).toHaveLength(Object.keys(Api.groups.AdminSourcePdfs.endpoints).length)

        const refusals = yield* Effect.forEach(requests, request =>
          request.pipe(Effect.asVoid, Effect.flip),
        )

        expect(refusals).toEqual(requests.map(() => new Unauthenticated()))
      }),
    )

    it.effect.each<{ situation: string; access: UserAccess }>([
      { situation: 'a user', access: noTeamAccess },
      {
        situation: 'staff who edit content and handle work items',
        access: {
          role: staffRole,
          permissions: [contentEditPermission, workItemsHandlePermission],
        },
      },
    ])('refuses $situation on every endpoint', ({ access }) =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(access)

        const refusals = yield* Effect.all([
          Effect.flip(client.AdminSourcePdfs.RequestSourcePdf({ payload: { size } })),
          Effect.flip(
            client.AdminSourcePdfs.ConfirmSourcePdf({ params: { assetId: unknownAssetId } }),
          ),
        ])

        expect(refusals).toEqual([new StaffPermissionRequired(), new StaffPermissionRequired()])
      }),
    )

    it.effect('issues an address up to the size limit and for no other size', () =>
      Effect.gen(function* () {
        const { jar, baseUrl, client } = yield* sourceManager

        const statusOf = (requested: number) =>
          Effect.promise(async () => {
            const response = await jar.fetch(new URL('/api/v1/admin/sources/uploads', baseUrl), {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ size: requested }),
            })

            return response.status
          })

        expect(yield* statusOf(0)).toBe(400)
        expect(yield* statusOf(maxPdfUploadSize + 1)).toBe(400)

        const issued = yield* client.AdminSourcePdfs.RequestSourcePdf({
          payload: { size: ByteSize.make(maxPdfUploadSize) },
        })

        expect(issued.uploadUrl).toContain(issued.assetId)
      }),
    )

    it.effect('answers that an upload nobody requested does not exist', () =>
      Effect.gen(function* () {
        const { client } = yield* sourceManager

        const failure = yield* Effect.flip(
          client.AdminSourcePdfs.ConfirmSourcePdf({ params: { assetId: unknownAssetId } }),
        )

        expect(failure).toEqual(new ContentUploadNotFound())
      }),
    )
  })
})
