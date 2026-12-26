import { describe, expect, it } from '@effect/vitest'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Option } from 'effect'

import { section } from '../testing/SourceSamples.js'
import * as SharedSectionResponseMapper from './SharedSectionResponseMapper.js'

describe('SharedSectionResponseMapper', () => {
  it('writes each section with its content and the addresses of its images', () => {
    const content = paragraphs('Text')

    const units = [
      section('art:1'),
      { ...section('art:1/pkt:1', { parent: 'art:1' }), content: Option.some(content) },
    ]

    expect(SharedSectionResponseMapper.toResponses(units, new Map())).toMatchObject([
      { address: 'art:1', parentAddress: null, title: null, marker: null, content: null },
      { address: 'art:1/pkt:1', parentAddress: 'art:1', content: { content, assets: [] } },
    ])
  })
})
