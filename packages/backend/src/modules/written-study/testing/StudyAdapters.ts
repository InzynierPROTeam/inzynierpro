import { Layer } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'

import * as WrittenStudy from '../layers.js'

export const adaptersRuntime = Layer.merge(examRuntime, onTestDatabase(WrittenStudy.adapters))
