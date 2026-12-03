import { SHARE_POSTER_HEIGHT, SHARE_POSTER_WIDTH } from '@inzpro/utils/poster'
import { Data, Effect } from 'effect'
import { saveFile } from '~platform/lib/file-download'

export class PosterShareError extends Data.TaggedError('PosterShareError')<{
  readonly cause: unknown
}> {}

const posterFontWeights = [400, 500, 600, 700, 800, 900] as const

const waitForPosterFonts = Effect.tryPromise({
  try: async () => {
    await Promise.all(
      posterFontWeights.map(weight => document.fonts.load(`${weight} 48px "InzynierPRO Poster"`)),
    )
    await document.fonts.ready
  },
  catch: cause => new PosterShareError({ cause }),
})

const capturePosterBlob = (element: HTMLElement) =>
  Effect.tryPromise({
    try: async () => {
      const { snapdom } = await import('@zumer/snapdom')

      return snapdom.toBlob(element, {
        format: 'png',
        width: SHARE_POSTER_WIDTH,
        height: SHARE_POSTER_HEIGHT,
        dpr: 1,
      })
    },
    catch: cause => new PosterShareError({ cause }),
  })

const isShareFailure = (name: string) => (error: PosterShareError) =>
  error.cause instanceof DOMException && error.cause.name === name

export const canSharePosterFiles = (file: File) => navigator.canShare?.({ files: [file] }) === true

export const sharePosterFile = (file: File) =>
  Effect.gen(function* () {
    if (!canSharePosterFiles(file)) {
      return yield* saveFile(file, file.name)
    }

    yield* Effect.tryPromise({
      try: () => navigator.share({ files: [file] }),
      catch: cause => new PosterShareError({ cause }),
    }).pipe(
      Effect.catchIf(isShareFailure('AbortError'), () => Effect.void),
      Effect.catchIf(isShareFailure('NotAllowedError'), () => saveFile(file, file.name)),
    )
  })

export const exportSharePoster = (element: HTMLElement, filename: string) =>
  Effect.gen(function* () {
    yield* waitForPosterFonts
    const blob = yield* capturePosterBlob(element)

    yield* sharePosterFile(new File([blob], filename, { type: blob.type }))
  })
