import { ExternalUrl } from '@inzpro/domain/common/external-url'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

const digits = /^\d+$/

export const recordUrl = () =>
  Schema.String.check(
    Schema.makeFilter(value => Schema.is(ExternalUrl)(value.trim()), {
      message: m['records.urlInvalid'](),
    }),
  )

export const recordOrder = (maximum: number) =>
  Schema.String.check(
    Schema.makeFilter(value => digits.test(value) && Number(value) <= maximum, {
      message: m['records.orderInvalid'](),
    }),
  )
