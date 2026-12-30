import { AttemptQuestion } from '@inzpro/api-contracts/modules/mock-exams/responses'
import { InternalServerError } from '@inzpro/api-contracts/utils/api-error'
import { expect } from '@playwright/test'
import { Schema } from 'effect'
import { platformUrl } from '~e2e/environment'
import { smallPathConfiguration, test } from '~e2e/fixtures/platform/test'
import { toastsOn } from '~e2e/support/live-regions'
import { chooseExamOption, finishMockExam, openQuestionMap } from '~e2e/support/mock-exam'
import { reportUnclearQuestion } from '~e2e/support/question-reports'

test('a learner starts the seeded mock exam from the study panel, browses its questions and resumes it', async ({
  onboarded: { page },
}) => {
  const mockExamTile = page.getByRole('region', { name: 'Egzamin' })

  await page.goto('/pisemny')
  await mockExamTile.getByRole('link', { name: 'Przejdź do egzaminów' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Ostatni egzamin' })).toBeVisible()
  await expect(page.getByText('Przed Tobą pierwszy egzamin.')).toBeVisible()
  await page.getByRole('link', { name: 'Zacznij pierwszy egzamin' }).click()

  await expect(page.getByText('6 z 10 poprawnych odpowiedzi')).toBeVisible()
  await page.getByRole('button', { name: 'Rozpocznij egzamin' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 1 z 10' })).toBeVisible()
  await expect(page.getByText('Odpowiedziano 0 / 10')).toBeVisible()
  await expect(page.getByRole('timer', { name: 'Pozostały czas' })).toHaveText(
    /^00:(10:00|09:\d{2})$/,
  )

  const answers = page.getByRole('radiogroup', { name: 'Wybierz odpowiedź' }).getByRole('radio')

  await expect(answers).toHaveCount(3)
  await answers.first().click()
  await expect(answers.first()).toBeChecked()

  await (await openQuestionMap(page)).getByRole('link', { name: 'Pytanie 7' }).click()
  await expect(page.getByRole('dialog', { name: 'Mapa pytań' })).toBeHidden()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 7 z 10' })).toBeVisible()

  await page.goto('/pisemny')
  await mockExamTile.getByRole('link', { name: 'Przejdź do egzaminów' }).click()
  await expect(page.getByText('Egzamin trwa')).toBeVisible()
  await page.getByRole('link', { name: 'Wróć do egzaminu' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 1 z 10' })).toBeVisible()
})

test('a learner saves, changes and flags answers that survive a reload', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny/egzamin/start')
  await page.getByRole('button', { name: 'Rozpocznij egzamin' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 1 z 10' })).toBeVisible()

  const answers = page.getByRole('radiogroup', { name: 'Wybierz odpowiedź' }).getByRole('radio')
  const save = page.getByRole('button', { name: 'Zapisz odpowiedź' })
  const next = page.getByRole('link', { name: 'Następne pytanie' })
  const flag = page.getByRole('button', { name: 'Wróć do tego pytania później' })

  await answers.first().click()
  await save.click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 2 z 10' })).toBeVisible()
  await expect(page.getByText('Odpowiedziano 1 / 10')).toBeVisible()

  await flag.click()
  await expect(toastsOn(page).getByText('Pytanie 2 oznaczono do powrotu.')).toBeVisible()
  await expect(flag).toHaveAttribute('aria-pressed', 'true')

  await page.reload()
  await expect(flag).toHaveAttribute('aria-pressed', 'true')
  const navigator = await openQuestionMap(page)
  await expect(navigator.getByRole('link', { name: 'Pytanie 1, z odpowiedzią' })).toBeVisible()
  await expect(
    navigator.getByRole('link', { name: 'Pytanie 2, bez odpowiedzi, do powrotu' }),
  ).toBeVisible()

  await navigator.getByRole('link', { name: 'Pytanie 1,' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 1 z 10' })).toBeVisible()
  await expect(answers.first()).toBeChecked()
  await expect(next).toBeVisible()

  await answers.nth(1).click()
  await expect(next).toBeHidden()
  await save.click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 2 z 10' })).toBeVisible()

  await page.reload()
  await (await openQuestionMap(page)).getByRole('link', { name: 'Pytanie 1,' }).click()
  await expect(answers.nth(1)).toBeChecked()
})

test.describe('on a path without a blueprint', () => {
  test.use({ pathConfiguration: smallPathConfiguration })

  test('the mock exam is shown as unavailable', async ({ onboarded: { page } }) => {
    await page.goto('/pisemny/egzamin/start')
    await expect(page.getByRole('heading', { level: 1, name: 'Egzamin' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Rozpocznij egzamin' })).toBeHidden()
  })
})

test('a learner finishes an exam, reviews answers and opens its summary from history', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny/egzamin/start')
  await page.getByRole('button', { name: 'Rozpocznij egzamin' }).click()
  await page.getByRole('button', { name: 'Wróć do tego pytania później' }).click()
  await expect(toastsOn(page).getByText('Pytanie 1 oznaczono do powrotu.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Zgłoś błąd' })).toHaveCount(0)
  await chooseExamOption(page, 'Zakończ egzamin')
  const confirmation = page.getByRole('dialog', { name: 'Zakończyć egzamin?' })
  await expect(confirmation).toContainText('Bez odpowiedzi: 10')
  await expect(confirmation).toContainText('Do powrotu: 1')
  await confirmation.getByRole('button', { name: 'Zakończ i zobacz wynik' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Podsumowanie egzaminu' })).toBeVisible()
  await expect(page.getByText('Wynik: niezaliczony', { exact: true })).toBeVisible()
  const review = page.getByRole('region', { name: 'Pytania i Twoje odpowiedzi' })
  const retry = review.getByRole('button', { name: 'Powtórz pytania' })
  await expect(review.getByRole('article')).toHaveCount(5)
  await expect(retry).toHaveCount(0)
  await expect(review.getByRole('article').first()).toContainText('Bez odpowiedzi')
  await expect(review.getByRole('article').first()).toContainText('Poprawna odpowiedź')
  await expect(review.getByRole('article').first()).toContainText('Wyjaśnienie')
  await expect(review.getByRole('button', { name: 'Zgłoś błąd' })).toHaveCount(5)
  await reportUnclearQuestion(
    review.getByRole('article').first().getByRole('button', { name: 'Zgłoś błąd' }),
  )
  await review
    .getByRole('article')
    .first()
    .getByRole('button', { name: 'Dodaj do ulubionych' })
    .click()
  await expect(
    review.getByRole('article').first().getByRole('button', { name: 'Usuń z ulubionych' }),
  ).toBeVisible()
  await review.getByRole('article').first().getByRole('button', { name: 'Dodaj notatkę' }).click()
  const note = page.getByRole('dialog', { name: 'Twoja notatka' })
  await note
    .getByRole('textbox', { name: 'Treść notatki' })
    .fill('Wrócić do tego przepisu przed egzaminem.')
  await note.getByRole('button', { name: 'Zapisz notatkę' }).click()
  await expect(note).toBeHidden()
  await expect(
    review.getByRole('article').first().getByRole('button', { name: 'Edytuj notatkę' }),
  ).toBeVisible()
  await review.getByRole('article').last().scrollIntoViewIfNeeded()
  await expect(review.getByRole('article')).toHaveCount(10)
  await expect(retry).toBeVisible()
  const summaryUrl = page.url()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Podsumowanie egzaminu' })).toBeVisible()
  await page.goto('/pisemny/egzamin')
  await page.getByRole('region', { name: 'Historia podejść' }).getByRole('link').first().click()
  await expect(page).toHaveURL(summaryUrl)

  await expect(review.getByRole('article').first()).toBeVisible()
  await review.getByRole('article').nth(3).scrollIntoViewIfNeeded()
  await review.getByRole('article').nth(4).scrollIntoViewIfNeeded()
  await expect(retry).toBeVisible()
  await retry.click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 1 z 10' })).toBeVisible()
  await expect(page.getByText('Odpowiedziano 0 / 10')).toBeVisible()

  await page.goto('/pisemny/egzamin/start')
  await expect(page.getByRole('heading', { name: 'Egzamin aż do skutku' })).toBeVisible()
  await expect(page.getByText('Próg zaliczenia', { exact: true })).toHaveCount(0)

  await page.goto('/profil/zgloszenia')
  const report = page.getByRole('region', { name: 'Moje zgłoszenia' }).getByRole('listitem')
  await expect(report).toContainText('Przegląd egzaminu')
  await expect(report).toContainText('Pytanie pisemne')
})

test('a learner who answered every question finishes the exam from the last question without a confirmation', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny/egzamin/start')
  await page.getByRole('button', { name: 'Rozpocznij egzamin' }).click()

  const answers = page.getByRole('radiogroup', { name: 'Wybierz odpowiedź' }).getByRole('radio')

  for (const position of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    await expect(
      page.getByRole('heading', { level: 1, name: `Pytanie ${position} z 10` }),
    ).toBeVisible()
    await answers.first().click()
    await page.getByRole('button', { name: 'Zapisz odpowiedź' }).click()
  }

  await expect(page.getByText('Odpowiedziano 10 / 10')).toBeVisible()
  await page.getByRole('button', { name: 'Zakończ egzamin' }).click()
  await expect(page.getByRole('dialog', { name: 'Zakończyć egzamin?' })).toBeHidden()
  await expect(page.getByRole('heading', { level: 1, name: 'Podsumowanie egzaminu' })).toBeVisible()
})

test('finishing straight after the last answer waits until that answer is saved', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny/egzamin/start')
  await page.getByRole('button', { name: 'Rozpocznij egzamin' }).click()

  const answers = page.getByRole('radiogroup', { name: 'Wybierz odpowiedź' }).getByRole('radio')
  const release = Promise.withResolvers<void>()
  await page.route('**/questions/10/answer', async route => {
    await release.promise
    await route.continue()
  })

  for (const position of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    await expect(
      page.getByRole('heading', { level: 1, name: `Pytanie ${position} z 10` }),
    ).toBeVisible()
    await answers.first().click()
    await page.getByRole('button', { name: 'Zapisz odpowiedź' }).click()
  }

  const finish = page.getByRole('button', { name: 'Zakończ egzamin' })
  await expect(finish).toBeDisabled()
  release.resolve()
  await finish.click()

  await expect(page.getByRole('heading', { level: 1, name: 'Podsumowanie egzaminu' })).toBeVisible()
  await expect(page.getByText('W tym bez odpowiedzi').locator('..')).toContainText('0')
})

test('exam writes reconcile their own state without refetching unrelated reads', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny/egzamin/start')
  await expect(page.getByRole('button', { name: 'Rozpocznij egzamin' })).toBeVisible()
  const reads: Array<string> = []
  page.on('request', request => {
    if (request.method() === 'GET' && request.url().includes('/mock-exams/')) {
      reads.push(new URL(request.url()).pathname)
    }
  })

  const nextQuestion = page.waitForResponse(
    response => response.url().endsWith('/questions/2') && response.request().method() === 'GET',
  )

  await page.getByRole('button', { name: 'Rozpocznij egzamin' }).click()
  await expect(page.getByRole('heading', { name: 'Pytanie 1 z 10' })).toBeVisible()
  await nextQuestion
  await expect(page.getByRole('radio')).toHaveCount(3)
  expect(
    reads.filter(path => path.endsWith('/preview') || path.endsWith('/history')),
  ).toStrictEqual([])
  reads.length = 0
  await page.getByRole('radio').first().click()

  const attemptRefreshed = page.waitForResponse(
    response =>
      /\/attempts\/[^/]+$/.test(new URL(response.url()).pathname) &&
      response.request().method() === 'GET',
  )

  const saved = page.waitForResponse(response => response.url().endsWith('/questions/1/answer'))
  await page.getByRole('button', { name: 'Zapisz odpowiedź' }).click()
  await saved
  await attemptRefreshed
  await expect(page.getByRole('heading', { name: 'Pytanie 2 z 10' })).toBeVisible()
  await expect(page.getByText('Odpowiedziano 1 / 10')).toBeVisible()
  expect(reads.filter(path => /\/attempts\/[^/]+$/.test(path))).toHaveLength(1)
  expect(reads.filter(path => path.endsWith('/questions/2'))).toHaveLength(0)
  reads.length = 0

  const questionRefreshed = page.waitForResponse(
    response => response.url().endsWith('/questions/2') && response.request().method() === 'GET',
  )

  const flagAttemptRefreshed = page.waitForResponse(
    response =>
      /\/attempts\/[^/]+$/.test(new URL(response.url()).pathname) &&
      response.request().method() === 'GET',
  )

  const flagged = page.waitForResponse(response => response.url().endsWith('/questions/2/flag'))
  await page.getByRole('button', { name: 'Wróć do tego pytania później' }).click()
  await flagged
  await Promise.all([questionRefreshed, flagAttemptRefreshed])
  await expect(page.getByRole('button', { name: 'Wróć do tego pytania później' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(reads.filter(path => /\/attempts\/[^/]+$/.test(path))).toHaveLength(1)
  expect(reads.filter(path => path.endsWith('/questions/2'))).toHaveLength(1)
  await expect(toastsOn(page).getByText('Pytanie 2 oznaczono do powrotu.')).toBeVisible()
  reads.length = 0
  await finishMockExam(page)
  await expect(
    page.getByRole('heading', { name: 'Podsumowanie egzaminu', exact: true }),
  ).toBeVisible()
  const review = page.getByRole('region', { name: 'Pytania i Twoje odpowiedzi' })
  const first = review.getByRole('article').first()
  await expect(first.getByRole('radio')).toHaveCount(3)
  expect(reads.filter(path => /\/questions\/\d+$/.test(path))).toStrictEqual([])
  reads.length = 0
  await first.getByRole('button', { name: 'Dodaj do ulubionych' }).click()
  await expect(first.getByRole('button', { name: 'Usuń z ulubionych' })).toBeEnabled()
  await first.getByRole('button', { name: 'Dodaj notatkę' }).click()
  const note = page.getByRole('dialog', { name: 'Twoja notatka' })
  await note.getByRole('textbox', { name: 'Treść notatki' }).fill('Notatka bez odświeżania wyniku.')
  await note.getByRole('button', { name: 'Zapisz notatkę' }).click()
  await expect(note).toBeHidden()
  await expect(first.getByRole('button', { name: 'Edytuj notatkę' })).toBeVisible()
  await first.getByRole('button', { name: 'Edytuj notatkę' }).click()
  await note.getByRole('textbox', { name: 'Treść notatki' }).fill('')
  await note.getByRole('button', { name: 'Zapisz notatkę' }).click()
  await expect(note).toBeHidden()
  await expect(first.getByRole('button', { name: 'Dodaj notatkę' })).toBeVisible()
  expect(
    reads.filter(path => /\/attempts\/[^/]+$/.test(path) || path.endsWith('/review')),
  ).toStrictEqual([])
  await page.goto('/pisemny/egzamin')

  const summaryPrefetched = page.waitForResponse(response =>
    /\/attempts\/[^/]+$/.test(new URL(response.url()).pathname),
  )

  const reviewPrefetched = page.waitForResponse(response =>
    new URL(response.url()).pathname.endsWith('/review'),
  )

  await page.getByRole('link', { name: 'Zobacz podsumowanie' }).hover()
  await Promise.all([summaryPrefetched, reviewPrefetched])
  await expect(page).toHaveURL(/\/pisemny\/egzamin$/)
})

test('failed exam answer and flag writes restore the saved question and navigator', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny/egzamin/start')
  await page.getByRole('button', { name: 'Rozpocznij egzamin' }).click()
  await expect(page.getByRole('heading', { name: 'Pytanie 1 z 10' })).toBeVisible()
  await page.route('**/questions/1/answer', route =>
    route.fulfill({
      status: 500,
      json: Schema.encodeSync(InternalServerError)(
        new InternalServerError({ type: 'internal_server_error', message: 'Test failure' }),
      ),
    }),
  )
  await page.getByRole('radio').first().click()
  await page.getByRole('button', { name: 'Zapisz odpowiedź' }).click()
  await expect(
    toastsOn(page).getByText('Nie udało się zapisać odpowiedzi. Spróbuj ponownie.'),
  ).toBeVisible()
  await (
    await openQuestionMap(page)
  )
    .getByRole('link', { name: 'Pytanie 1, bez odpowiedzi', exact: true })
    .click()
  await expect(page.getByRole('radio').first()).not.toBeChecked()
  await page.route('**/questions/1/flag', route =>
    route.fulfill({
      status: 500,
      json: Schema.encodeSync(InternalServerError)(
        new InternalServerError({ type: 'internal_server_error', message: 'Test failure' }),
      ),
    }),
  )
  const flag = page.getByRole('button', { name: 'Wróć do tego pytania później' })
  await flag.click()
  await expect(
    toastsOn(page).getByText('Nie udało się oznaczyć pytania. Spróbuj ponownie.'),
  ).toBeVisible()
  await expect(flag).toHaveAttribute('aria-pressed', 'false')
  await expect(
    (await openQuestionMap(page)).getByRole('link', {
      name: 'Pytanie 1, bez odpowiedzi',
      exact: true,
    }),
  ).toBeVisible()
})

test('a flag set while an answer is on its way survives the delayed answer response', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny/egzamin/start')
  await page.getByRole('button', { name: 'Rozpocznij egzamin' }).click()
  await expect(page.getByRole('heading', { name: 'Pytanie 1 z 10' })).toBeVisible()
  const saved = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  await page.route('**/questions/1/answer', async route => {
    const response = await route.fetch()
    saved.resolve()
    await release.promise
    await route.fulfill({ response })
  })
  await page.getByRole('radio').first().click()
  await page.getByRole('button', { name: 'Zapisz odpowiedź' }).click()
  await saved.promise
  await (
    await openQuestionMap(page)
  )
    .getByRole('link', { name: 'Pytanie 1, z odpowiedzią', exact: true })
    .click()
  const flag = page.getByRole('button', { name: 'Wróć do tego pytania później' })
  await flag.click()
  await expect(toastsOn(page).getByText('Pytanie 1 oznaczono do powrotu.')).toBeVisible()
  await expect(flag).toBeEnabled()

  const reconciled = page.waitForResponse(
    response => response.url().endsWith('/questions/1') && response.request().method() === 'GET',
  )

  release.resolve()
  await reconciled
  await expect(flag).toHaveAttribute('aria-pressed', 'true')
  await expect(
    (await openQuestionMap(page)).getByRole('link', {
      name: 'Pytanie 1, z odpowiedzią, do powrotu',
      exact: true,
    }),
  ).toBeVisible()
})

test('an answer saved on another device is shown instead of the one that would overwrite it', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny/egzamin/start')

  const shown = page.waitForResponse(
    response => response.url().endsWith('/questions/1') && response.request().method() === 'GET',
  )

  await page.getByRole('button', { name: 'Rozpocznij egzamin' }).click()

  const response = await shown

  const question = Schema.decodeUnknownSync(Schema.toCodecJson(AttemptQuestion))(
    await response.json(),
  )

  const answers = page.getByRole('radiogroup', { name: 'Wybierz odpowiedź' }).getByRole('radio')

  await expect(answers).toHaveCount(3)

  const saved = await page.request.put(`${response.url()}/answer`, {
    headers: { origin: platformUrl },
    data: { answerId: question.answers[0]!.id, expectedVersion: question.version },
  })

  expect(saved.ok()).toBe(true)

  await answers.nth(1).click()
  await page.getByRole('button', { name: 'Zapisz odpowiedź' }).click()

  await expect(
    page.getByText(
      'Odpowiedź na to pytanie zmieniono na innym urządzeniu. Sprawdź ją i zapisz ponownie.',
    ),
  ).toBeVisible()
  await (await openQuestionMap(page)).getByRole('link', { name: 'Pytanie 1,' }).click()
  await expect(answers.first()).toBeChecked()
})

test('a learner who ran out of time sees the badges the exam earned at every width', async ({
  onboarded: { page },
}) => {
  const attemptUrl = /\/mock-exams\/paths\/[^/]+\/attempts\/[^/]+(\/finish)?$/

  const timedOut = <Attempt extends { readonly status: string }>(attempt: Attempt) => ({
    ...attempt,
    endReason: 'time-expired',
    badges: [
      { code: 'first_passed_mock_exam', xp: 250 },
      { code: 'perfect_mock_exam', xp: 250 },
      { code: 'unpaused_mock_exam_pass', xp: 100 },
    ],
  })

  await page.route(attemptUrl, async route => {
    const response = await route.fetch()
    const body = Schema.decodeUnknownSync(Schema.JsonObject)(await response.json())

    const decodeAttempt = Schema.decodeUnknownSync(
      Schema.StructWithRest(Schema.Struct({ status: Schema.String }), [Schema.JsonObject]),
    )

    if (route.request().method() === 'POST') {
      await route.fulfill({
        response,
        json: { ...body, attempt: timedOut(decodeAttempt(body.attempt)) },
      })

      return
    }

    await route.fulfill({
      response,
      json: body.status === 'finished' ? timedOut(decodeAttempt(body)) : body,
    })
  })

  await page.goto('/pisemny/egzamin/start')
  await page.getByRole('button', { name: 'Rozpocznij egzamin' }).click()
  await finishMockExam(page)
  await expect(page.getByText('Czas minął. Wynik obliczono z zapisanych odpowiedzi.')).toBeVisible()

  const badges = page.getByRole('list', { name: 'Zdobyte odznaki' })

  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(badges.getByRole('listitem')).toHaveCount(3)
    await expect(badges).toBeInViewport()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true)
  }
})

test('a learner answers and flags questions, pauses and resumes the exam, then finishes and sees the pause in the summary', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny/egzamin/start')
  await page.getByRole('button', { name: 'Rozpocznij egzamin' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 1 z 10' })).toBeVisible()

  const answers = page.getByRole('radiogroup', { name: 'Wybierz odpowiedź' }).getByRole('radio')
  const flag = page.getByRole('button', { name: 'Wróć do tego pytania później' })
  const questionMap = page.getByRole('button', { name: 'Mapa pytań' })
  const paused = page.getByRole('heading', { name: 'Egzamin wstrzymany' })

  await answers.first().click()
  await page.getByRole('button', { name: 'Zapisz odpowiedź' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 2 z 10' })).toBeVisible()
  await flag.click()
  await expect(toastsOn(page).getByText('Pytanie 2 oznaczono do powrotu.')).toBeVisible()

  await page.getByRole('button', { name: 'Wstrzymaj egzamin' }).click()
  await expect(paused).toBeVisible()
  await expect(page.getByRole('timer', { name: 'Pozostały czas, wstrzymany' })).toBeVisible()
  await expect(answers).toHaveCount(0)
  await expect(questionMap).toBeHidden()

  await page.reload()
  await expect(paused).toBeVisible()
  await expect(answers).toHaveCount(0)

  await page.getByRole('button', { name: 'Wznów egzamin' }).last().click()
  await expect(paused).toBeHidden()
  await expect(page.getByRole('timer', { name: 'Pozostały czas' })).toBeVisible()
  await expect(answers).toHaveCount(3)
  await expect(flag).toHaveAttribute('aria-pressed', 'true')
  await expect(
    (await openQuestionMap(page)).getByRole('link', { name: 'Pytanie 1, z odpowiedzią' }),
  ).toBeVisible()
  await page.keyboard.press('Escape')

  await chooseExamOption(page, 'Zakończ egzamin')
  const confirmation = page.getByRole('dialog', { name: 'Zakończyć egzamin?' })
  await expect(confirmation).toContainText('Bez odpowiedzi: 9')
  await expect(confirmation).toContainText('Do powrotu: 1')
  await confirmation.getByRole('button', { name: 'Zakończ i zobacz wynik' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Podsumowanie egzaminu' })).toBeVisible()
  await expect(
    page.getByRole('listitem').filter({ hasText: 'Liczba przerw' }).getByText('1', { exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'Czas przerw' })).toBeVisible()
})

test('a learner confirms abandoning a paused exam, sees it in history and starts a new attempt', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny/egzamin/start')
  await page.getByRole('button', { name: 'Rozpocznij egzamin' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 1 z 10' })).toBeVisible()
  const abandonedUrl = page.url()
  await chooseExamOption(page, 'Porzuć egzamin')
  const confirmation = page.getByRole('dialog', { name: 'Porzucić egzamin?' })
  await expect(confirmation).toContainText('nie zostanie oceniony')
  await confirmation.getByRole('button', { name: 'Wróć do egzaminu' }).click()
  await expect(confirmation).toBeHidden()
  await expect(page.getByRole('radiogroup', { name: 'Wybierz odpowiedź' })).toBeVisible()

  await page.getByRole('button', { name: 'Wstrzymaj egzamin' }).click()
  await expect(page.getByRole('heading', { name: 'Egzamin wstrzymany' })).toBeVisible()
  await chooseExamOption(page, 'Porzuć egzamin')
  await confirmation.getByRole('button', { name: 'Porzuć bez wyniku' }).click()
  await expect(page).toHaveURL(/\/pisemny\/egzamin$/)
  await expect(page.getByText('Egzamin porzucony', { exact: true })).toBeVisible()
  await expect(
    page.getByRole('region', { name: 'Historia podejść' }).getByRole('link'),
  ).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Zobacz podsumowanie' })).toHaveCount(0)

  await page.goto(abandonedUrl)
  await expect(page).toHaveURL(/\/pisemny\/egzamin$/)
  await page.getByRole('link', { name: 'Zacznij nowy egzamin' }).click()
  await page.getByRole('button', { name: 'Rozpocznij egzamin' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 1 z 10' })).toBeVisible()
  expect(page.url()).not.toBe(abandonedUrl)
})
