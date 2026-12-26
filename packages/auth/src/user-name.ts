import type { Uuid } from '@inzpro/domain/common/id'
import { Effect } from 'effect'
import { Digest } from 'effect/crypto'

const suffixLength = 6

export const generateUserName = Effect.fn('Auth.UserName.generateUserName')(function* (seed: Uuid) {
  const digest = yield* Digest.Digest
  const hash = yield* digest.digestHex(Digest.sha256, new TextEncoder().encode(seed))

  return `Inżynier#${hash.slice(0, suffixLength).toUpperCase()}`
}, Effect.provide(Digest.layerWebCrypto))
