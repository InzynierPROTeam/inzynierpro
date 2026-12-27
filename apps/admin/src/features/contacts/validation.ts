import { Email } from '@inzpro/domain/common/email'
import { maxContactTextLength } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { Schema } from 'effect'
import { requiredText } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

export const contactText = () => requiredText(maxContactTextLength, m['records.required']())

export const isEmail = (value: string) => Schema.is(Email)(value.trim())

export const absentWhenBlank = (value: string) => value.trim() || null
