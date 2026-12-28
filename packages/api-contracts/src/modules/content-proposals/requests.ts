import { Uuid } from '@inzpro/domain/common/id'
import { Schema } from 'effect'

export const ContentProposalParams = Schema.Struct({ revisionId: Uuid })
