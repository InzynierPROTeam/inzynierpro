import { bytesPerMebibyte } from '@inzpro/domain/common/bytes'
import { fixtureAssetId, richContentNodeFixtures } from '@inzpro/rich-content/fixtures'
import {
  type AnyRichContent,
  type AnyRichContentNode,
  paragraphs,
  RichContent,
} from '@inzpro/rich-content/rich-content'
import type { Editor } from '@tiptap/core'
import { Schema } from 'effect'
import { act, useState } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { Toaster } from '~ui/components/toast.js'
import { render } from '~ui/test/render.js'

import type { RichTextEditorAsset, RichTextEditorLabels } from './context.js'
import { RichTextEditor, RichTextEditorContent, RichTextEditorPreview } from './editor.js'
import { RichTextEditorImageButton } from './image.js'
import {
  RichTextEditorBlocks,
  RichTextEditorHistory,
  RichTextEditorMarks,
  RichTextEditorTableControls,
  RichTextEditorToolbar,
} from './toolbar.js'

const labels: RichTextEditorLabels = {
  content: 'Treść',
  toolbar: 'Formatowanie',
  undo: 'Cofnij',
  redo: 'Ponów',
  bold: 'Pogrubienie',
  italic: 'Kursywa',
  superscript: 'Indeks górny',
  subscript: 'Indeks dolny',
  paragraph: 'Akapit',
  heading: level => `Nagłówek ${level}`,
  bulletList: 'Lista punktowana',
  orderedList: 'Lista numerowana',
  blockquote: 'Cytat',
  insertTable: 'Wstaw tabelę',
  addRow: 'Dodaj wiersz',
  addColumn: 'Dodaj kolumnę',
  deleteRow: 'Usuń wiersz',
  deleteColumn: 'Usuń kolumnę',
  toggleHeaderRow: 'Wiersz nagłówka',
  deleteTable: 'Usuń tabelę',
  insertImage: 'Wstaw obraz',
  editImage: 'Edytuj opis obrazu',
  removeImage: 'Usuń obraz',
  imageFile: 'Plik',
  imageAlt: 'Tekst alternatywny',
  imageCaption: 'Podpis',
  imageAltRequired: 'Opisz obraz.',
  imageFileRequired: 'Wybierz plik.',
  imageTooLarge: 'Obraz może mieć do 5 MB.',
  imageUploaded: 'Obraz przesłany.',
  imageUploadFailed: 'Nie udało się przesłać obrazu.',
  uploading: 'Przesyłanie…',
  insert: 'Wstaw',
  save: 'Zapisz',
  cancel: 'Anuluj',
  close: 'Zamknij',
}

const uploadedAssetId = '70000000-0000-7000-8000-000000000002'

type Options = {
  assets?: ReadonlyArray<RichTextEditorAsset>
  disabled?: boolean
  onUpload?: (file: File) => Promise<RichTextEditorAsset>
}

const open = async (
  initial: AnyRichContent,
  {
    assets,
    disabled,
    onUpload = async () => ({ id: uploadedAssetId, url: 'https://assets.example.test/new.png' }),
  }: Options = {},
) => {
  const changes: Array<RichContent> = []
  const decode = Schema.decodeUnknownSync(RichContent)

  const Harness = ({ value }: { value: RichContent }) => {
    const [current, setCurrent] = useState(value)
    const [given, setGiven] = useState(value)

    if (given !== value) {
      setGiven(value)
      setCurrent(value)
    }

    return (
      <RichTextEditor
        value={current}
        onValueChange={next => {
          changes.push(next)
          setCurrent(next)
        }}
        labels={labels}
        assets={assets}
        disabled={disabled}
      >
        <RichTextEditorToolbar>
          <RichTextEditorHistory />
          <RichTextEditorMarks />
          <RichTextEditorBlocks />
          <RichTextEditorTableControls />
          <RichTextEditorImageButton onUpload={onUpload} />
        </RichTextEditorToolbar>
        <RichTextEditorContent />
        <section aria-label="Podgląd">
          <RichTextEditorPreview />
        </section>
        <Toaster closeLabel="Zamknij komunikat" />
      </RichTextEditor>
    )
  }

  const container = await render(<Harness value={decode(initial)} />)

  const content = () => {
    const element = container.querySelector<HTMLElement & { editor: Editor }>('[role="textbox"]')

    if (element === null) {
      throw new Error('The editor did not render')
    }

    return element
  }

  return {
    container,
    changes,
    content,
    editor: () => content().editor,
    preview: () => container.querySelector('[aria-label="Podgląd"]'),
    blocks: (): ReadonlyArray<AnyRichContentNode> => decode(changes.at(-1)).doc.content,
    replace: (value: AnyRichContent) => render(<Harness value={decode(value)} />),
  }
}

const button = (name: string) => {
  const found = [...document.querySelectorAll('button')].find(
    element => (element.getAttribute('aria-label') ?? element.textContent) === name,
  )

  if (found === undefined) {
    throw new Error(`No button "${name}"`)
  }

  return found
}

const click = (name: string) => act(async () => button(name).click())

const run = (command: () => void) => act(async () => command())

const paste = (element: HTMLElement, html: string) =>
  act(async () => {
    const event = new Event('paste', { bubbles: true, cancelable: true })

    Object.defineProperty(event, 'clipboardData', {
      value: { getData: (type: string) => (type === 'text/html' ? html : ''), files: [] },
    })
    element.dispatchEvent(event)
  })

const appendParagraph = (editor: Editor) =>
  run(() => {
    editor.commands.insertContentAt(editor.state.doc.content.size, {
      type: 'paragraph',
      content: [{ type: 'text', text: 'Dopisek' }],
    })
  })

describe('schema round-trip', () => {
  test.each(Object.entries(richContentNodeFixtures))(
    'keeps %s content through an edit',
    async (_name, fixture) => {
      const view = await open(fixture)

      await appendParagraph(view.editor())

      const [first] = view.blocks()

      expect(first).toMatchObject(fixture.doc.content[0])
    },
  )

  test('keeps a list item that starts with something other than a paragraph', async () => {
    const list: AnyRichContent = {
      version: 1,
      doc: {
        type: 'doc',
        content: [
          {
            type: 'bulletList',
            content: [
              { type: 'listItem', content: [...richContentNodeFixtures.table.doc.content] },
            ],
          },
        ],
      },
    }

    const view = await open(list)

    await appendParagraph(view.editor())

    expect(view.blocks()[0]).toMatchObject(list.doc.content?.[0] ?? {})
  })

  test('loading a value reports no change', async () => {
    const view = await open(richContentNodeFixtures.table)

    await view.replace(richContentNodeFixtures.bulletList)

    expect(view.content().textContent).toContain('Inwestor')
    expect(view.changes).toEqual([])
  })

  test('a replaced value cannot be undone into the previous one', async () => {
    const view = await open(paragraphs('Pierwsze'))

    await view.replace(paragraphs('Drugie'))

    expect(button('Cofnij').disabled).toBe(true)
  })
})

describe('formatting', () => {
  test.each([
    ['Pogrubienie', 'bold'],
    ['Kursywa', 'italic'],
    ['Indeks górny', 'superscript'],
    ['Indeks dolny', 'subscript'],
  ])('%s marks the selection', async (name, mark) => {
    const view = await open(paragraphs('Stan'))

    await run(() => view.editor().commands.selectAll())
    await click(name)

    expect(view.blocks()[0]).toMatchObject({ content: [{ marks: [{ type: mark }] }] })
    expect(button(name).getAttribute('aria-pressed')).toBe('true')
  })

  test.each([
    ['Nagłówek 2', { type: 'heading', attrs: { level: 2 } }],
    ['Nagłówek 4', { type: 'heading', attrs: { level: 4 } }],
    ['Lista punktowana', { type: 'bulletList' }],
    ['Lista numerowana', { type: 'orderedList' }],
    ['Cytat', { type: 'blockquote' }],
  ])('%s turns the paragraph into that block', async (name, block) => {
    const view = await open(paragraphs('Stan'))

    await click(name)

    expect(view.blocks()[0]).toMatchObject(block)
  })

  test('a table is inserted with a header row and gains rows', async () => {
    const view = await open(paragraphs('Stan'))

    await click('Wstaw tabelę')
    await click('Dodaj wiersz')

    const table = view.blocks().find(node => node.type === 'table')

    expect(table?.content).toHaveLength(4)
    expect(table?.content?.[0]?.content?.map(cell => cell.type)).toEqual([
      'tableHeader',
      'tableHeader',
      'tableHeader',
    ])
  })

  test('the preview shows the edited value with the learner renderer', async () => {
    const view = await open(paragraphs('Stan'))

    await click('Nagłówek 3')

    expect(view.preview()?.querySelector('.typeset h3')?.textContent).toBe('Stan')
  })

  test('a disabled editor cannot be edited', async () => {
    const view = await open(paragraphs('Stan'), { disabled: true })

    expect(view.content().getAttribute('contenteditable')).toBe('false')
    expect(button('Pogrubienie').disabled).toBe(true)
  })
})

describe('pasted content', () => {
  const pasted = async (html: string) => {
    const view = await open(paragraphs('x'))

    await run(() => view.editor().commands.selectAll())
    await paste(view.content(), html)

    return view.blocks()
  }

  test('keeps supported formatting and drops the rest', async () => {
    const content = await pasted(
      '<p style="color:red"><a href="https://example.com">Link</a> <u>i</u> <code>kod</code> <strong>ważne</strong></p><script>alert(1)</script>',
    )

    expect(content).toEqual([
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Link i kod ' },
          { type: 'text', text: 'ważne', marks: [{ type: 'bold' }] },
        ],
      },
    ])
  })

  test.each([
    ['h1', 2],
    ['h2', 2],
    ['h5', 4],
    ['h6', 4],
  ])('turns %s into a supported heading', async (tag, level) => {
    expect(await pasted(`<${tag}>Zakres</${tag}>`)).toMatchObject([
      { type: 'heading', attrs: { level } },
    ])
  })

  test('joins a line break into the text', async () => {
    expect(await pasted('<p>Pierwsza<br>druga</p>')).toMatchObject([
      { content: [{ text: 'Pierwsza druga' }] },
    ])
  })

  test('drops images without an asset', async () => {
    const content = await pasted(
      '<p>Przed</p><img src="https://example.com/x.png" alt="x"><figure data-asset-id="nie-uuid" data-alt="x"></figure><p>Po</p>',
    )

    expect(content.map(node => node.type)).toEqual(['paragraph', 'paragraph'])
  })

  test('keeps an image copied from the editor', async () => {
    const content = await pasted(
      `<p>Przed</p><figure data-asset-id="${fixtureAssetId}" data-alt="Schody"></figure>`,
    )

    expect(content[1]).toEqual({
      type: 'image',
      attrs: { assetId: fixtureAssetId, alt: 'Schody', caption: null },
    })
  })

  test.each(['0', '12345678901234567'])(
    'repairs a list start of %s the schema refuses',
    async start => {
      expect(await pasted(`<ol start="${start}"><li>a</li></ol>`)).toMatchObject([
        { type: 'orderedList', attrs: { start: 1 } },
      ])
    },
  )

  test('repairs cell spans the schema refuses', async () => {
    const content = await pasted(
      '<table><tbody><tr><td colspan="0" rowspan="-2">b</td></tr></tbody></table>',
    )

    expect(content).toMatchObject([
      { type: 'table', content: [{ content: [{ attrs: { colspan: 1, rowspan: 1 } }] }] },
    ])
  })

  test('drops table rows left without cells', async () => {
    const content = await pasted(
      '<table><tbody><tr><td rowspan="3">a</td></tr><tr></tr><tr></tr></tbody></table>',
    )

    expect(content).toMatchObject([
      { type: 'table', content: [{ content: [{ attrs: { rowspan: 1 } }] }] },
    ])
  })

  test.each([
    [
      'an aligned cell',
      '<table><tbody><tr><td style="text-align:left">a</td></tr></tbody></table>',
    ],
    ['a lettered list', '<ol type="a"><li>a</li></ol>'],
  ])('keeps the cursor in place after pasting %s', async (_case, html) => {
    const view = await open(paragraphs('pierwszy\n\ndrugi\n\ntrzeci'))

    await run(() => view.editor().commands.setTextSelection(9))
    await paste(view.content(), html)
    await run(() => view.editor().commands.insertContent('!'))

    expect(view.blocks().at(-1)).toEqual(paragraphs('trzeci').doc.content[0])
  })
})

describe('tables', () => {
  test('deleting a column leaves no row without cells', async () => {
    const cell = (text: string, rowspan = 1) => ({
      type: 'tableCell' as const,
      attrs: { colspan: 1, rowspan },
      content: paragraphs(text).doc.content,
    })

    const view = await open({
      version: 1,
      doc: {
        type: 'doc',
        content: [
          {
            type: 'table',
            content: [
              { type: 'tableRow', content: [cell('a', 2), cell('b')] },
              { type: 'tableRow', content: [cell('c')] },
            ],
          },
        ],
      },
    })

    await run(() => {
      view.editor().state.doc.descendants((node, position) => {
        if (node.text === 'b') {
          view.editor().commands.setTextSelection(position)
        }
      })
    })
    await click('Usuń kolumnę')

    expect(view.blocks()[0]).toEqual({
      type: 'table',
      content: [{ type: 'tableRow', content: [cell('a')] }],
    })
  })
})

const type = (label: string, value: string) =>
  act(async () => {
    const input = [...document.querySelectorAll('label')].find(
      element => element.textContent === label,
    )?.control

    if (!input) {
      throw new Error(`No field "${label}"`)
    }

    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })

const submit = (name: string) =>
  act(async () => {
    button(name).closest('form')?.requestSubmit()
  })

const chooseFile = (file: File) =>
  act(async () => {
    const input = document.querySelector<HTMLInputElement>('input[type="file"]')

    if (input === null) {
      throw new Error('No file field')
    }

    Object.defineProperty(input, 'files', { value: [file], configurable: true })
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })

const file = (size = 8) => new File([new Uint8Array(size)], 'schody.png', { type: 'image/png' })

describe('images', () => {
  test('an uploaded image is inserted with its texts and previewed', async () => {
    const onUpload = vi.fn(async () => ({ id: uploadedAssetId, url: 'https://a.test/new.png' }))
    const view = await open(paragraphs('Stan'), { onUpload })
    const chosen = file()

    await click('Wstaw obraz')
    await chooseFile(chosen)
    await type('Tekst alternatywny', ' Przekrój ')
    await type('Podpis', 'Rys. 1')
    await submit('Wstaw')

    expect(onUpload).toHaveBeenCalledExactlyOnceWith(chosen)
    expect(view.blocks()).toContainEqual({
      type: 'image',
      attrs: { assetId: uploadedAssetId, alt: 'Przekrój', caption: 'Rys. 1' },
    })
    expect(view.preview()?.querySelector('img')?.getAttribute('src')).toBe('https://a.test/new.png')
  })

  test.each([
    ['without alternative text', file(), '', 'Opisz obraz.'],
    ['over 5 MB', file(5 * bytesPerMebibyte + 1), 'Schody', 'Obraz może mieć do 5 MB.'],
  ])('an image %s is not uploaded', async (_case, chosen, alt, message) => {
    const onUpload = vi.fn(async () => ({ id: uploadedAssetId, url: null }))
    const view = await open(paragraphs('Stan'), { onUpload })

    await click('Wstaw obraz')
    await chooseFile(chosen)
    await type('Tekst alternatywny', alt)
    await submit('Wstaw')

    expect(document.querySelector('[role="dialog"] [role="alert"]')?.textContent).toBe(message)
    expect(onUpload).not.toHaveBeenCalled()
    expect(view.changes).toEqual([])
  })

  test('a failed upload can be retried with the same file and description', async () => {
    const onUpload = vi
      .fn(async () => ({ id: uploadedAssetId, url: 'https://a.test/new.png' }))
      .mockRejectedValueOnce(new Error('offline'))

    const view = await open(paragraphs('Stan'), { onUpload })
    const chosen = file()

    await click('Wstaw obraz')
    await chooseFile(chosen)
    await type('Tekst alternatywny', 'Schody')
    await submit('Wstaw')

    expect(document.querySelector('[data-slot="toast"]')?.textContent).toContain(
      'Nie udało się przesłać obrazu.',
    )
    expect(view.changes).toEqual([])

    await submit('Wstaw')

    expect(onUpload).toHaveBeenNthCalledWith(2, chosen)
    expect(view.preview()?.querySelector('img')?.alt).toBe('Schody')
  })

  test('the texts of an image can be changed, but not emptied', async () => {
    const view = await open(richContentNodeFixtures.image)

    await click('Edytuj opis obrazu')
    await type('Tekst alternatywny', ' ')
    await submit('Zapisz')

    expect(view.changes).toEqual([])

    await type('Tekst alternatywny', 'Bieg schodów')
    await type('Podpis', '')
    await submit('Zapisz')

    expect(view.blocks()[0]).toEqual({
      type: 'image',
      attrs: { assetId: fixtureAssetId, alt: 'Bieg schodów', caption: null },
    })
  })

  test('a second image is added after the first, not over it', async () => {
    const view = await open(paragraphs('Stan'))

    const insert = async (alt: string) => {
      await click('Wstaw obraz')
      await chooseFile(file())
      await type('Tekst alternatywny', alt)
      await submit('Wstaw')
    }

    await run(() => view.editor().commands.focus('end'))
    await insert('Pierwszy')
    await insert('Drugi')
    await run(() => view.editor().commands.insertContent('Dopisek'))

    expect(view.blocks()).toMatchObject([
      { type: 'paragraph' },
      { type: 'image', attrs: { alt: 'Pierwszy' } },
      { type: 'image', attrs: { alt: 'Drugi' } },
      { type: 'paragraph', content: [{ text: 'Dopisek' }] },
    ])
  })

  test('an image is added after a selected one', async () => {
    const view = await open(richContentNodeFixtures.image)

    await run(() => view.editor().commands.setNodeSelection(0))
    await click('Wstaw obraz')
    await chooseFile(file())
    await type('Tekst alternatywny', 'Drugi')
    await submit('Wstaw')

    expect(view.blocks()).toMatchObject([
      richContentNodeFixtures.image.doc.content[0],
      { type: 'image', attrs: { alt: 'Drugi' } },
      { type: 'paragraph' },
    ])
  })

  test('an image can be removed', async () => {
    const view = await open(richContentNodeFixtures.image)

    await click('Usuń obraz')

    expect(view.blocks()).toEqual([{ type: 'paragraph' }])
  })
})
