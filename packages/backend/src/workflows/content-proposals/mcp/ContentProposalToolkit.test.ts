import { describe, expect, it } from '@effect/vitest'
import { Context } from 'effect'
import { Tool } from 'effect/ai'

import { ContentProposalToolkit } from './ContentProposalToolkit.js'

describe('ContentProposalToolkit', () => {
  it('declares every proposal tool as changing data without destroying it', () => {
    const tools = Object.values(ContentProposalToolkit.tools)

    expect(tools.map(tool => tool.name)).toEqual([
      'add_regional_link',
      'propose_written_question',
      'propose_oral_question',
      'propose_knowledge_check',
      'propose_question_fix',
    ])
    expect(tools.map(tool => Context.get(tool.annotations, Tool.Destructive))).toEqual([
      false,
      false,
      false,
      false,
      false,
    ])
  })
})
