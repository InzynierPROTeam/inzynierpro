import { Uuid } from '@inzpro/domain/common/id'
import { SecureRandom } from 'effect/crypto'
import { useRef } from 'react'

export const useSubmissionId = () => {
  const last = useRef<{ readonly content: string; readonly id: Uuid }>(undefined)

  return <Content>(content: Content) => {
    const serialized = JSON.stringify(content)

    if (last.current?.content !== serialized) {
      last.current = { content: serialized, id: Uuid.make(SecureRandom.uuidV7Unsafe()) }
    }

    return last.current.id
  }
}
