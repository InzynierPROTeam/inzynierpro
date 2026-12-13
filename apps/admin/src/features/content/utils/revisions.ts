import type { WrittenRevision } from '@inzpro/api-contracts/modules/content-catalogue/responses'

export const revisionDifferences = (left: WrittenRevision, right: WrittenRevision) => {
  const answers = (revision: WrittenRevision) =>
    JSON.stringify(revision.answers.map(({ text, isCorrect }) => [text, isCorrect]))

  return {
    body: left.body !== right.body,
    answers: answers(left) !== answers(right),
    explanation:
      JSON.stringify(left.explanation.content) !== JSON.stringify(right.explanation.content),
  }
}

export const correctShare = ({ answerCount, correctCount }: WrittenRevision) =>
  answerCount === 0 ? 0 : Math.round((correctCount / answerCount) * 100)
