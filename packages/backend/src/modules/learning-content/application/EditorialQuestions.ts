import { Context, Effect, Layer } from 'effect'

import { EditorialReader } from './ports/EditorialReader.js'

export class EditorialQuestions extends Context.Service<
  EditorialQuestions,
  (typeof EditorialReader)['Service']
>()('backend/learning-content/EditorialQuestions') {
  static readonly layer = Layer.effect(
    EditorialQuestions,
    Effect.gen(function* () {
      const editorialReader = yield* EditorialReader

      return EditorialQuestions.of({
        search: Effect.fn('EditorialQuestions.search')(filter => editorialReader.search(filter)),
        previews: Effect.fn('EditorialQuestions.previews')((ids, targets) =>
          editorialReader.previews(ids, targets),
        ),
      })
    }),
  )
}
