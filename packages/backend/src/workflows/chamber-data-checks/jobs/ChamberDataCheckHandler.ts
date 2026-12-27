import { Effect } from 'effect'

import * as CheckChamberDataCommand from '../application/CheckChamberDataCommand.js'

export const handle = Effect.fn('ChamberDataChecks.ChamberDataCheckHandler.handle')(function* () {
  yield* CheckChamberDataCommand.execute()
})
