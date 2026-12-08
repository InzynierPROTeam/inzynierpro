import type { UserQualificationPath } from '@inzpro/api-contracts/modules/preparation/responses'
import {
  type OralQuestionScope,
  pathOralQuestionScope,
  reportedInMyChamberOralQuestionScope,
} from '@inzpro/domain/modules/oral-study/oral-study-session'

export const getOralQuestionScope = (
  path: Pick<UserQualificationPath, 'districtChamber'>,
  isChamberFilterOn: boolean,
): OralQuestionScope =>
  isChamberFilterOn && path.districtChamber !== null
    ? reportedInMyChamberOralQuestionScope
    : pathOralQuestionScope
