import { Data } from 'effect'

export class ChecklistNotCurrent extends Data.TaggedError('ChecklistNotCurrent') {}

export class ChecklistItemNotFound extends Data.TaggedError('ChecklistItemNotFound') {}
