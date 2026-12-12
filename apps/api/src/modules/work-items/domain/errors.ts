import { Data } from 'effect'

export class InvalidWorkChange extends Data.TaggedError('InvalidWorkChange') {}
