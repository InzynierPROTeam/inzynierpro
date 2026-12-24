import { Effect } from 'effect'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

export const newAccount = signedInVisitor.pipe(Effect.map(visitor => visitor.userId))
