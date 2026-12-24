import { paragraphs } from '@inzpro/rich-content/rich-content'

export const newWritten = (body: string) => ({
  body,
  answers: [
    { text: 'A', isCorrect: true },
    { text: 'B', isCorrect: false },
    { text: 'C', isCorrect: false },
  ],
  explanation: paragraphs('Wyjaśnienie.'),
  references: [],
})

export const newOral = (body: string) => ({
  body: paragraphs(body),
  answer: paragraphs('Odpowiedź.'),
  references: [],
})

export const newCheck = (prompt: string) => ({
  format: 'true_false' as const,
  prompt,
  options: [
    { text: 'Prawda', isCorrect: true },
    { text: 'Fałsz', isCorrect: false },
  ],
  explanation: paragraphs('Wyjaśnienie.'),
})
