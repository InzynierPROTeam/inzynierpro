import { Option } from 'effect'

import type {
  ChamberDataCheck,
  ChamberDataFinding,
  ChamberDataSubject,
} from './ChamberDataCheck.js'

const isAbout = (subject: ChamberDataSubject) => (other: ChamberDataSubject) =>
  other.chamberId === subject.chamberId &&
  other.reason === subject.reason &&
  Option.getOrNull(other.examSessionId) === Option.getOrNull(subject.examSessionId)

export const reconcileChamberData = (
  open: ReadonlyArray<ChamberDataCheck>,
  findings: ReadonlyArray<ChamberDataFinding>,
) => ({
  toOpen: findings.filter(finding => !open.some(isAbout(finding))),
  toClose: open.filter(check => !findings.some(isAbout(check))),
})
