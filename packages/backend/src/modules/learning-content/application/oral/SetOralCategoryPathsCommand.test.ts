import { describe, expect, it } from '@effect/vitest'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { QualificationKindCode } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { QualificationScopeCode } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { SpecializationCode } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Effect, Layer } from 'effect'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'

import * as fix from '../../testing/EditingStubs.js'
import { OralCategoryRepository } from '../ports/OralCategoryRepository.js'
import * as SetOralCategoryPathsCommand from './SetOralCategoryPathsCommand.js'

const unknownPathId = QualificationPathId.make(fix.actorId)

const pathNamed = (id: QualificationPathId) => ({
  id,
  generalChamberId: GeneralChamberId.make(fix.actorId),
  name: id,
  specialization: {
    code: SpecializationCode.make('architektoniczna'),
    name: 'Specialization',
    description: null,
  },
  kind: { code: QualificationKindCode.make('projektowanie'), name: 'Kind' },
  scope: { code: QualificationScopeCode.make('bez-ograniczen'), name: 'Scope' },
})

const world = ({ exists = true } = {}) => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(QualificationDirectory, {
      paths: Effect.succeed([pathNamed(fix.firstPathId), pathNamed(fix.secondPathId)]),
    }),
    Layer.mock(OralCategoryRepository, {
      lock: recorder.answers('lock', exists),
      pathIds: recorder.answers('pathIds', [fix.firstPathId]),
      lockPath: recorder.answers('lockPath', undefined),
      assign: recorder.answers('assign', undefined),
      unassign: recorder.answers('unassign', undefined),
    }),
  )

  return { recorder, layer }
}

const choosing = (pathIds: ReadonlyArray<QualificationPathId>) =>
  SetOralCategoryPathsCommand.execute({
    actorId: fix.actorId,
    categoryId: fix.categoryId,
    pathIds,
  })

describe('choosing the paths of an oral category', () => {
  it.effect('assigns the added paths, unassigns the removed ones and logs it', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      yield* choosing([fix.secondPathId])

      expect(recorder.calls.get('assign')).toEqual([fix.secondPathId, fix.categoryId])
      expect(recorder.calls.get('unassign')).toEqual([fix.firstPathId, fix.categoryId])
      expect(recorder.entries).toContain(`activity set_oral_category_paths ${fix.categoryId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect.each([
    {
      situation: 'a path that does not exist',
      given: {},
      pathIds: [unknownPathId],
      tag: 'InvalidOralStructure',
    },
    {
      situation: 'a category that does not exist',
      given: { exists: false },
      pathIds: [fix.secondPathId],
      tag: 'OralCategoryNotFound',
    },
  ])('refuses $situation', ({ given, pathIds, tag }) => {
    const { recorder, layer } = world(given)

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(choosing(pathIds))

      expect(refused._tag).toBe(tag)
      expect(recorder.entries).not.toContain('assign')
      expect(recorder.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
