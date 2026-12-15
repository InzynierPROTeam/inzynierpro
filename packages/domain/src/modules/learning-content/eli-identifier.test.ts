import { Option, Schema } from 'effect'
import { expect, test } from 'vitest'

import { EliInput, readEliIdentifier } from './eli-identifier.js'

const decode = Schema.decodeSync(EliInput)

test.each([
  'du/2024/0725',
  'https://eli.gov.pl/eli/DU/2024/725/tj',
  'https://api.sejm.gov.pl/eli/acts/DU/2024/725/text.html',
])('canonicalizes ELI input %s', input =>
  expect(readEliIdentifier(decode(input))).toEqual(Option.some('DU/2024/725')),
)

test.each(['DU/2024/0', 'https://example.org/eli/DU/2024/725/tj'])(
  'rejects invalid ELI input %s',
  input => expect(() => decode(input)).toThrow(),
)
