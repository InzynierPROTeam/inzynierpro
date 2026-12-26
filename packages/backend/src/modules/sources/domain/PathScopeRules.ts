import { Option } from 'effect'

import type { PathScopeNotice, StudiedPathScope } from './PathScopeModel.js'

export const noticeOf = ({
  label,
  namesSessions,
  namesLearnerSession,
  learnerHasSession,
}: StudiedPathScope): Option.Option<PathScopeNotice> =>
  learnerHasSession && namesSessions && !namesLearnerSession
    ? Option.some({ listLabel: label })
    : Option.none()
