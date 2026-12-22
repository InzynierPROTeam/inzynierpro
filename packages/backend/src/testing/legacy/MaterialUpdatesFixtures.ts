import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { SecureRandom } from 'effect/crypto'
import { collectMaterialUpdate } from '~backend/modules/material-updates/application/CollectMaterialUpdateCommand.js'
import { MaterialUpdateRunId } from '~backend/modules/material-updates/domain/MaterialUpdateModel.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'

export const newMaterialUpdateRunId = () => MaterialUpdateRunId.make(SecureRandom.uuidV7Unsafe())

export const collectFixtureMaterialUpdate = (
  pathId: QualificationPathId,
  runId: MaterialUpdateRunId = newMaterialUpdateRunId(),
) => runFixture(collectMaterialUpdate(pathId, runId))
