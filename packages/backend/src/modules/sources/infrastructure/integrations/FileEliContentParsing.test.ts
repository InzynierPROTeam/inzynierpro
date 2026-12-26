import { describe, expect, it } from '@effect/vitest'
import { JSDOM } from 'jsdom'

import * as FileEliContentParsing from './FileEliContentParsing.js'

const element = (html: string) => {
  const root = new JSDOM(`<div id="root">${html}</div>`).window.document.getElementById('root')

  if (root === null) {
    throw new Error('The fixture has no root')
  }

  return root
}

const paragraphOf = (text: string) => ({
  type: 'paragraph',
  content: [{ type: 'text', text }],
})

describe('contentBlocks', () => {
  it('keeps marks, breaks lines and trims the paragraph', () => {
    expect(
      FileEliContentParsing.contentBlocks(element('<p>  a <b><i>b</i></b><br>H<sub>2</sub> </p>')),
    ).toEqual([
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'a ' },
          { type: 'text', text: 'b', marks: [{ type: 'bold' }, { type: 'italic' }] },
          { type: 'text', text: '\n' },
          { type: 'text', text: 'H' },
          { type: 'text', text: '2', marks: [{ type: 'subscript' }] },
        ],
      },
    ])
  })

  it('drops a paragraph, list or table that holds nothing', () => {
    expect(
      FileEliContentParsing.contentBlocks(element('<p> </p><ul></ul><table></table>')),
    ).toEqual([])
  })

  it('reads a list, a table with a header and a quotation', () => {
    expect(
      FileEliContentParsing.contentBlocks(
        element(
          '<ol><li>one</li></ol><table><thead><tr><th>h</th></tr></thead><tr><td></td></tr></table><div class="cite-box"><div data-template="xText">quoted</div></div>',
        ),
      ),
    ).toMatchObject([
      { type: 'orderedList', content: [{ type: 'listItem', content: [paragraphOf('one')] }] },
      {
        type: 'table',
        content: [
          { content: [{ type: 'tableHeader', content: [paragraphOf('h')] }] },
          { content: [{ type: 'tableCell', content: [{ type: 'paragraph' }] }] },
        ],
      },
      { type: 'blockquote', content: [paragraphOf('quoted')] },
    ])
  })
})
