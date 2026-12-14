import type { WrittenRevision } from '@inzpro/api-contracts/modules/written-content/responses'
import { maxPercent } from '@inzpro/domain/common/percent'

export const revisionDifferences = (left: WrittenRevision, right: WrittenRevision) => {
  const answers = (revision: WrittenRevision) =>
    JSON.stringify(revision.answers.map(({ text, isCorrect }) => [text, isCorrect]))

  const references = (revision: WrittenRevision) =>
    JSON.stringify(
      revision.references.map(({ document, address, page, kind, isCritical }) => [
        document.id,
        address,
        page,
        kind,
        isCritical,
      ]),
    )

  return {
    body: left.body !== right.body,
    answers: answers(left) !== answers(right),
    explanation:
      JSON.stringify(left.explanation.content) !== JSON.stringify(right.explanation.content),
    references: references(left) !== references(right),
  }
}

const correctAnswerText = (revision: WrittenRevision) =>
  revision.answers.find(answer => answer.isCorrect)?.text

export const correctAnswerChanged = (published: WrittenRevision, draft: WrittenRevision) =>
  correctAnswerText(published) !== correctAnswerText(draft)

export const correctShare = ({ answerCount, correctCount }: WrittenRevision) =>
  answerCount === 0 ? 0 : Math.round((correctCount / answerCount) * maxPercent)
