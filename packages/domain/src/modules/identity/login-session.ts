import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const LoginSessionId = Uuid.pipe(Schema.brand('LoginSessionId'))

export type LoginSessionId = typeof LoginSessionId.Type
