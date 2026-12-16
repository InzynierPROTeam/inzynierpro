import { Option, Schema } from 'effect'
import { describe, expect, it } from 'vitest'

import {
  allowsDocumentUnit,
  defaultDocumentSectionMarker,
  DocumentSectionAddress,
  documentSectionLabel,
  documentUnitLabel,
  enclosingUnitAddress,
  isCitableDocumentSection,
  isDocumentOutlineSection,
} from './document-section-address.js'

const address = Schema.decodeSync(DocumentSectionAddress)

describe('DocumentSectionAddress', () => {
  it.each([
    ['cz:1', 'cz. 1'],
    ['rozdz:2', 'rozdz. 2'],
    ['cz:1/rozdz:3', 'cz. 1 rozdz. 3'],
    ['dz:ii/rozdz:1', 'dz. II rozdz. 1'],
    ['ks:i/tyt:iii/dz:2/rozdz:4/odd:1', 'ks. I tyt. III dz. 2 rozdz. 4 odd. 1'],
    ['art:5', 'art. 5'],
    ['art:5/ust:1/pkt:2', 'art. 5 ust. 1 pkt 2'],
    ['art:29a/pkt:4/lit:b', 'art. 29a pkt 4 lit. b'],
    ['art:29/ust:4/pkt:2/lit:a/tir:1', 'art. 29 ust. 4 pkt 2 lit. a tiret pierwsze'],
    [
      'art:5/ust:1/pkt:2/lit:a/tir:2/dtir:3',
      'art. 5 ust. 1 pkt 2 lit. a tiret drugie podwójne tiret trzecie',
    ],
    ['art:5/ust:1/pkt:2/lit:a/tir:20', 'art. 5 ust. 1 pkt 2 lit. a tiret dwudzieste'],
    ['art:5/ust:1/pkt:2/lit:a/tir:21', 'art. 5 ust. 1 pkt 2 lit. a tiret 21'],
    ['par:12/ust:3', '§ 12 ust. 3'],
    ['tab:3', 'tab. 3'],
    ['zal:1', 'zał. nr 1'],
    ['zal:1/tab:2', 'zał. nr 1 tab. 2'],
  ])('labels %s as "%s"', (normalized, label) => {
    expect(documentSectionLabel(address(normalized))).toBe(label)
  })

  it.each([
    '',
    'art',
    'art:',
    'art:0',
    'art:05',
    'ART:5',
    'art:5/',
    'art:5//ust:1',
    'ust:1',
    'pkt:2',
    'lit:a',
    'txt:0',
    'tir:1',
    'art:5/lit:a',
    'art:5/ust:1/ust:2',
    'art:5/par:1',
    'rozdz:2/art:5',
    'tab:3/pkt:1',
    'lit:1',
    'art:5/pkt:2/lit:4',
    'art:5/ust:1/tir:a',
    'art:5/ust:1/tir:0',
    'art:5/ust:1/txt:1a',
    'art:5/txt:1/pkt:1',
    'art:5/ust:1/dtir:1',
    'ust:1/art:5',
    'dz:ii/art:5',
    'rozdz:2/dz:1',
    'dz:abc',
    'foo:1',
  ])('rejects the normalized address "%s"', value => {
    expect(Schema.is(DocumentSectionAddress)(value)).toBe(false)
  })
})

describe('documentSectionLabel for unnumbered text', () => {
  it('cites the numbered unit the text belongs to', () => {
    expect(documentSectionLabel(address('art:18/ust:1/txt:1'))).toBe('art. 18 ust. 1')
    expect(documentUnitLabel(address('art:18/ust:1/txt:1'))).toBe('ust. 1')
  })

  it('cannot be cited itself', () => {
    expect(isCitableDocumentSection(address('art:18/ust:1/txt:1'))).toBe(false)
    expect(isCitableDocumentSection(address('art:18/ust:1'))).toBe(true)
  })
})

describe('documentUnitLabel', () => {
  it.each([
    ['rozdz:5a', 'rozdz. 5a'],
    ['dz:iv', 'dz. IV'],
    ['art:62/ust:1/pkt:1/lit:a', 'lit. a'],
    ['art:29/ust:4/pkt:2/lit:a/tir:2', 'tiret drugie'],
    ['par:12/ust:3', 'ust. 3'],
    ['zal:2', 'zał. nr 2'],
  ])('labels the last unit of %s as "%s"', (normalized, label) => {
    expect(documentUnitLabel(address(normalized))).toBe(label)
  })
})

describe('enclosingUnitAddress', () => {
  it.each([
    ['art:62/ust:1/pkt:1/lit:a', Option.some('art:62/ust:1/pkt:1')],
    ['zal:1/tab:2', Option.some('zal:1')],
    ['dz:ii/rozdz:1', Option.some('dz:ii')],
    ['art:62', Option.none()],
    ['rozdz:2', Option.none()],
  ])('finds the unit that %s is part of', (normalized, enclosing) => {
    expect(enclosingUnitAddress(address(normalized))).toEqual(enclosing)
  })
})

describe('defaultDocumentSectionMarker', () => {
  it.each([
    ['art:18', 'Art. 18.'],
    ['art:29a', 'Art. 29a.'],
    ['par:12', '§ 12.'],
    ['art:18/ust:1', '1.'],
    ['art:18/ust:1/pkt:3', '3)'],
    ['art:20/ust:1/pkt:1a', '1a)'],
    ['art:62/ust:1/pkt:1/lit:b', 'b)'],
    ['art:29/ust:4/pkt:2/lit:a/tir:1', '–'],
    ['art:5/ust:1/pkt:2/lit:a/tir:1/dtir:1', '–'],
    ['dz:ii', 'Dział II'],
    ['dz:ii/rozdz:1', 'Rozdział 1'],
    ['rozdz:5a/odd:2', 'Oddział 2'],
    ['tyt:iii', 'Tytuł III'],
    ['ks:i', 'Księga I'],
    ['cz:1', 'Część 1'],
    ['tab:3', 'Tabela 3'],
    ['zal:1', 'Załącznik nr 1'],
  ])('marks %s as "%s"', (normalized, marker) => {
    expect(defaultDocumentSectionMarker(address(normalized))).toEqual(Option.some(marker))
  })

  it('has no marker for unnumbered text', () => {
    expect(defaultDocumentSectionMarker(address('art:18/ust:1/txt:1'))).toEqual(Option.none())
  })
})

describe('isDocumentOutlineSection', () => {
  it.each([
    ['rozdz:2', true],
    ['art:18', true],
    ['par:12', true],
    ['dz:ii/rozdz:1', true],
    ['dz:ii', true],
    ['art:18/ust:1', false],
    ['zal:1/tab:2', false],
  ])('treats %s as outline unit: %s', (normalized, isOutline) => {
    expect(isDocumentOutlineSection(address(normalized))).toBe(isOutline)
  })
})

it('supports unnumbered introductions, Roman divisions, numbered superscripts and double tirets', () => {
  expect(Schema.is(DocumentSectionAddress)('txt:1')).toBe(true)
  expect(Schema.is(DocumentSectionAddress)('cz:i/ks:ii/rozdz:iii/odd:iv/txt:1')).toBe(true)
  expect(Schema.is(DocumentSectionAddress)('art:5_2/ust:1/pkt:1/lit:a/tir:1/dtir:2')).toBe(true)
  expect(Schema.is(DocumentSectionAddress)('art:5_0')).toBe(false)
})

it('allows independent article citations inside chapters but rejects inverted divisions', () => {
  expect(allowsDocumentUnit(address('rozdz:1'), address('art:5'))).toBe(true)
  expect(allowsDocumentUnit(address('rozdz:1'), address('cz:1'))).toBe(false)
})
