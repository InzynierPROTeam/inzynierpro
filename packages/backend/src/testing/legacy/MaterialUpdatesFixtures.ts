import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { SecureRandom } from 'effect/crypto'
import { collectMaterialUpdate } from '~api/modules/material-updates/application/collect-material-update.command.js'
import { MaterialUpdateRunId } from '~api/modules/material-updates/domain/material-update.model.js'
import { runFixture } from '~api/test/run-fixture.js'

export const newMaterialUpdateRunId = () => MaterialUpdateRunId.make(SecureRandom.uuidV7Unsafe())

export const collectFixtureMaterialUpdate = (
  pathId: QualificationPathId,
  runId: MaterialUpdateRunId = newMaterialUpdateRunId(),
) => runFixture(collectMaterialUpdate(pathId, runId))
