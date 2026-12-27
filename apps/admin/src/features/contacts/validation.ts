import { Email } from '@inzpro/domain/common/email'
import { ExternalUrl } from '@inzpro/domain/common/external-url'
import {
  maxContactSortOrder,
  maxContactTextLength,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { Schema } from 'effect'
import { requiredText } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

const digits = /^\d+$/

const isOrder = (value: string) => digits.test(value) && Number(value) <= maxContactSortOrder

export const contactText = () => requiredText(maxContactTextLength, m['contacts.required']())

export const contactUrl = () =>
  Schema.String.check(
    Schema.makeFilter(value => Schema.is(ExternalUrl)(value.trim()), {
      message: m['contacts.urlInvalid'](),
    }),
  )

export const contactOrder = () =>
  Schema.String.check(Schema.makeFilter(isOrder, { message: m['contacts.orderInvalid']() }))

export const isEmail = (value: string) => Schema.is(Email)(value.trim())

export const absentWhenBlank = (value: string) => value.trim() || null
