import { Option } from 'effect'

export const permitsRetry = (source: {
  readonly isFinished: boolean
  readonly isRetry: boolean
  readonly passed: Option.Option<boolean>
  readonly hasFinishedRetry: boolean
}) =>
  source.isFinished &&
  !source.hasFinishedRetry &&
  Option.match(source.passed, { onNone: () => source.isRetry, onSome: passed => !passed })
