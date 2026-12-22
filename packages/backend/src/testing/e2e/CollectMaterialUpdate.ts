import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'

import { collectFixtureMaterialUpdate } from './material-updates-fixtures.js'

await collectFixtureMaterialUpdate(Schema.decodeUnknownSync(QualificationPathId)(process.argv[2]))
