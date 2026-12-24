import { Schema } from 'effect'

export const WorkChangeRefusal = Schema.Literals([
  'item_merged',
  'item_closed',
  'status_unchanged',
  'transition_not_allowed',
  'replaced_by_newer_item',
  'reply_required',
  'reply_not_accepted',
  'unknown_override_source',
  'repeated_override',
  'assignee_cannot_handle',
  'same_item',
  'source_not_attached',
  'source_not_accepted',
  'target_not_accepted',
  'assessment_question_mismatch',
  'fix_not_accepted',
  'not_a_candidate',
  'unknown_recalled_question',
  'unknown_question',
  'field_not_redactable',
  'nothing_to_restore',
  'reference_unresolvable',
  'fragment_already_decided',
])

export type WorkChangeRefusal = typeof WorkChangeRefusal.Type

export class WorkChangeRefused extends Schema.TaggedError<
  WorkChangeRefused,
  { readonly brand: unique symbol }
>()('WorkChangeRefused', { reason: WorkChangeRefusal }) {}
