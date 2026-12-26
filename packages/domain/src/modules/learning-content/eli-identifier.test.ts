import { Option, Schema } from 'effect'
import { expect, test } from 'vitest'

import { EliInput, readCitation, readEliIdentifier } from './eli-identifier.js'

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

test.each([
  ['Dz.U.25.418', 'DU/2025/418'],
  ['Dz.U.06.156.1118', 'DU/2006/1118'],
  ['Dz.U.98.151.987', 'DU/1998/987'],
  ['Dz. U. z 2026 r. poz. 524', 'DU/2026/524'],
  ['t.j. Dz.U. z 2024 r. poz. 1411 ze zm.', 'DU/2024/1411'],
  ['Dz.U. 2019 poz. 831', 'DU/2019/831'],
  ['Dz.U. z 2012 r. Nr 81, poz. 462', 'DU/2012/462'],
  ['Dz. U. z 2003 r. nr 164 poz. 1589', 'DU/2003/1589'],
  ['DZ.U.20.134', 'DU/2020/134'],
  ['M.P. z 2019 r. poz. 12', 'MP/2019/12'],
  ['M.P.21.90', 'MP/2021/90'],
  ['https://eli.gov.pl/eli/DU/2024/725/tj', 'DU/2024/725'],
])('reads the citation %s', (citation, identifier) =>
  expect(readCitation(citation)).toEqual(Option.some(identifier)),
)

test.each(['Prawo budowlane', 'Dz.U.25', 'Dz.U. z 2025 r.'])('reads no citation in %s', text =>
  expect(readCitation(text)).toEqual(Option.none()),
)
