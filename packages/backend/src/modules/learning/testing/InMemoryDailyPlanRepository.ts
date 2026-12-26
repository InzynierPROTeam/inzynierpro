import { defaultDailyPlanSettingsVersion } from '@inzpro/domain/modules/daily-plan/daily-plan'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { Array as Arr, DateTime, Effect, Layer, Option, Order, Ref } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { type DailyPlanKey, DailyPlanRepository } from '../application/ports/DailyPlanRepository.js'
import type { DailyPlanRecord, DailyPlanSettings, NewDailyPlan } from '../domain/DailyPlan.js'

type State = {
  readonly plans: ReadonlyMap<string, ReadonlyArray<DailyPlanRecord>>
  readonly settings: ReadonlyMap<string, ReadonlyArray<DailyPlanSettings>>
}

const idOf = ({ userId, pathId, part }: DailyPlanKey) => `${userId}/${pathId}/${part}`

const byStudyDay = Order.mapInput(DateTime.Order, (plan: DailyPlanRecord) => plan.studyDay)

const isOn = (studyDay: DateTime.Utc) => (plan: DailyPlanRecord) =>
  DateTime.Equivalence(plan.studyDay, studyDay)

const refusal = (cause: string) =>
  Effect.fail(new InfrastructureError({ service: 'DailyPlanRepository', cause }))

const checkTargetDate = ({ studyDay, targetDate }: NewDailyPlan) =>
  DateTime.isLessThan(targetDate, studyDay)
    ? refusal('A plan cannot target a date before its study day.')
    : Effect.void

export const layer = Layer.effect(
  DailyPlanRepository,
  Effect.gen(function* () {
    const state = yield* Ref.make<State>({ plans: new Map(), settings: new Map() })

    const plansOf = (key: DailyPlanKey) =>
      Effect.map(Ref.get(state), ({ plans }) => plans.get(idOf(key)) ?? [])

    const settingsOf = (key: DailyPlanKey) =>
      Effect.map(Ref.get(state), ({ settings }) => settings.get(idOf(key)) ?? [])

    const storePlans = (key: DailyPlanKey, next: ReadonlyArray<DailyPlanRecord>) =>
      Ref.update(state, current => ({
        ...current,
        plans: new Map(current.plans).set(idOf(key), next),
      }))

    const change = Effect.fnUntraced(function* (
      key: DailyPlanKey,
      studyDay: DateTime.Utc,
      update: (plan: DailyPlanRecord) => DailyPlanRecord,
    ) {
      const plans = yield* plansOf(key)
      const found = Arr.findFirst(plans, isOn(studyDay))

      if (Option.isNone(found)) {
        return Option.none<DailyPlanRecord>()
      }

      const changed = update(found.value)
      yield* checkTargetDate(changed)

      yield* storePlans(
        key,
        plans.map(plan => (isOn(studyDay)(plan) ? changed : plan)),
      )

      return Option.some(changed)
    })

    return DailyPlanRepository.of({
      findPlan: (key, studyDay) => Effect.map(plansOf(key), Arr.findFirst(isOn(studyDay))),
      findFirstPlanOfPace: (key, round, settingsVersion) =>
        Effect.map(plansOf(key), plans =>
          Arr.head(
            Arr.sort(
              plans.filter(
                plan => plan.round === round && plan.settingsVersion === settingsVersion,
              ),
              byStudyDay,
            ),
          ),
        ),
      findSettings: key =>
        Effect.map(settingsOf(key), settings =>
          Arr.last(
            Arr.sort(
              settings,
              Order.mapInput(Order.Number, (entry: DailyPlanSettings) => entry.version),
            ),
          ),
        ),
      createPlan: Effect.fnUntraced(function* (key, plan) {
        yield* checkTargetDate(plan)
        const plans = yield* plansOf(key)

        if (plans.some(isOn(plan.studyDay))) {
          return
        }

        yield* storePlans(key, [
          ...plans,
          {
            ...plan,
            completedQuestionCount: QuestionCount.make(0),
            roundCompletedAt: Option.none(),
          },
        ])
      }),
      replan: (key, { studyDay, targetDate, targetQuestionCount, settingsVersion }) =>
        Effect.asVoid(
          change(key, studyDay, plan => ({
            ...plan,
            targetDate,
            targetQuestionCount,
            settingsVersion,
          })),
        ),
      addSettings: Effect.fnUntraced(function* (key, added) {
        const settings = yield* settingsOf(key)

        if (added.version === defaultDailyPlanSettingsVersion) {
          return yield* refusal('The default settings are never stored.')
        }

        if (settings.some(entry => entry.version === added.version)) {
          return yield* refusal('This settings version is already stored.')
        }

        yield* Ref.update(state, current => ({
          ...current,
          settings: new Map(current.settings).set(idOf(key), [...settings, added]),
        }))
      }),
      countAnswer: (key, studyDay) =>
        change(key, studyDay, plan => ({
          ...plan,
          completedQuestionCount: QuestionCount.make(plan.completedQuestionCount + 1),
        })),
      completeRound: Effect.fnUntraced(function* (key, studyDay, completedAt) {
        const found = Arr.findFirst(yield* plansOf(key), isOn(studyDay))

        if (Option.exists(found, plan => Option.isSome(plan.roundCompletedAt))) {
          return Option.none()
        }

        return yield* change(key, studyDay, plan => ({
          ...plan,
          roundCompletedAt: Option.some(completedAt),
        }))
      }),
      deletePath: key =>
        Ref.update(state, current => {
          const plans = new Map(current.plans)
          const settings = new Map(current.settings)
          plans.delete(idOf(key))
          settings.delete(idOf(key))

          return { plans, settings }
        }),
    })
  }),
)
