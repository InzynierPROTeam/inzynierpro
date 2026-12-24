import type {
  UserExamGoal as UserExamGoalDto,
  UserQualificationPath as UserQualificationPathDto,
} from '@inzpro/api-contracts/modules/preparation/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'
import * as SharedSpecializationResponseMapper from '~backend/modules/qualifications/http/SharedSpecializationResponseMapper.js'

import type { UserExamGoal, UserQualificationPath } from '../domain/LearnerPath.js'

export const toGoalResponse = ({
  accessScopeAtChange,
  ...goal
}: UserExamGoal): UserExamGoalDto => ({
  ...goal,
  accessScope: accessScopeAtChange,
  writtenAt: dateTimeUtcToUtcIsoDateTime(goal.writtenAt),
  oralPlanningAt: dateTimeUtcToUtcIsoDateTime(goal.oralPlanningAt),
  oralExamDate: Option.getOrNull(Option.map(goal.oralExamDate, dateTimeUtcToUtcIsoDateTime)),
})

export const toPathResponse = (path: UserQualificationPath): UserQualificationPathDto => ({
  ...path,
  specialization: SharedSpecializationResponseMapper.toResponse(path.specialization),
  districtChamber: Option.getOrNull(path.districtChamber),
  goal: toGoalResponse(path.goal),
})
