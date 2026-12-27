import { describe, expect, it } from '@effect/vitest'
import { Context } from 'effect'
import { Tool } from 'effect/ai'

import { ChamberDataToolkit } from './ChamberDataToolkit.js'

describe('ChamberDataToolkit', () => {
  it('offers reading chamber data and proposing a change, which destroys nothing', () => {
    const tools = ChamberDataToolkit.tools

    expect(Object.keys(tools)).toEqual(['read_chamber_data', 'propose_chamber_update'])
    expect(Context.get(tools.read_chamber_data.annotations, Tool.Readonly)).toBe(true)
    expect(Context.get(tools.propose_chamber_update.annotations, Tool.Destructive)).toBe(false)
  })
})
