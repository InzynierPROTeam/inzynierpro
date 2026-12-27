import {
  EliAmendments,
  StartEliBuildPayload,
} from '@inzpro/api-contracts/modules/learning-content/requests'
import {
  discoverEliAmendments,
  EliStateDate,
  listedEliAmendments,
} from '@inzpro/domain/modules/learning-content/eli-build'
import { Button } from '@inzpro/ui/components/button'
import { Field, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { Textarea } from '@inzpro/ui/components/textarea'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Option, Schema } from 'effect'
import { useId } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { useStartEliBuildMutation } from '../hooks/useStartEliBuildMutation'

const baseText = 'base'
const BuildMode = Schema.Literals([baseText, listedEliAmendments, discoverEliAmendments])

type BuildForm = {
  identifier: string
  mode: typeof BuildMode.Type
  stateDate: string
  provisions: string
}

const payloadFor = (value: BuildForm) => {
  const { identifier, mode, stateDate } = value

  if (mode === baseText) {
    return { identifier }
  }

  if (mode === discoverEliAmendments) {
    return { identifier, amendments: { mode, stateDate } }
  }

  const provisions = value.provisions
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => {
      const [, act, article] = /^(\S+)\s+art\.\s*(\w+)$/iu.exec(line) ?? []

      return { identifier: act, article }
    })

  return { identifier, amendments: { mode, stateDate, provisions } }
}

const defaultValues: BuildForm = { identifier: '', mode: baseText, stateDate: '', provisions: '' }

const modeOptions = (): Array<{ value: typeof BuildMode.Type; label: string }> => [
  { value: baseText, label: m['sources.eliBaseOnly']() },
  { value: listedEliAmendments, label: m['sources.eliListedAmendments']() },
  { value: discoverEliAmendments, label: m['sources.eliAllAmendments']() },
]

const formSchema = () =>
  Schema.Struct({
    identifier: StartEliBuildPayload.fields.identifier,
    mode: BuildMode,
    stateDate: Schema.String,
    provisions: Schema.String,
  }).check(
    Schema.makeFilter(value => {
      if (value.mode === baseText) {
        return undefined
      }

      if (!Schema.is(EliStateDate)(value.stateDate)) {
        return { path: ['stateDate'], issue: m['sources.eliInvalidStateDate']() }
      }

      if (
        value.mode === listedEliAmendments &&
        Option.isNone(Schema.decodeUnknownOption(EliAmendments)(payloadFor(value).amendments))
      ) {
        return { path: ['provisions'], issue: m['sources.eliInvalidAmendments']() }
      }

      return undefined
    }),
  )

export const EliBuildForm = () => {
  const id = useId()

  const mutation = useStartEliBuildMutation()

  const form = useForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(formSchema()) },
    onSubmit: ({ value }) => {
      const payload = Schema.decodeUnknownSync(StartEliBuildPayload)(payloadFor(value))

      void toast.promise(mutation.mutateAsync({ payload }), {
        loading: { title: m['sources.eliSubmitting']() },
        success: { title: m['sources.eliSubmitted']() },
        error: { title: m['sources.error']() },
      })
    },
  })

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      noValidate
      className="flex w-full max-w-2xl min-w-0 flex-col gap-5"
      onSubmit={submitForm}
    >
      <fieldset
        disabled={mutation.isPending}
        className="flex min-w-0 flex-col gap-5"
      >
        <form.Field name="identifier">
          {field => (
            <Field>
              <Field data-invalid={!field.state.meta.isValid}>
                <FieldLabel htmlFor={`${id}-eliInput`}>{m['sources.eliInput']()}</FieldLabel>
                <Input
                  id={`${id}-eliInput`}
                  aria-required
                  aria-invalid={!field.state.meta.isValid}
                  placeholder={m['sources.eliExample']()}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={event => field.handleChange(event.target.value)}
                />
              </Field>
              {!field.state.meta.isValid && <FieldError>{m['sources.eliInvalid']()}</FieldError>}
            </Field>
          )}
        </form.Field>
        <form.Field name="mode">
          {field => (
            <Field>
              <FieldLabel htmlFor={field.name}>{m['sources.eliAmendmentMode']()}</FieldLabel>
              <Select
                value={field.state.value}
                onValueChange={value => field.handleChange(value ?? field.state.value)}
                items={modeOptions()}
              >
                <SelectTrigger
                  id={field.name}
                  className="w-full min-w-0"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {modeOptions().map(({ value, label }) => (
                    <SelectItem
                      key={value}
                      value={value}
                    >
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        </form.Field>
        <form.Subscribe selector={state => state.values.mode}>
          {mode =>
            mode !== baseText && (
              <>
                <form.Field name="stateDate">
                  {field => (
                    <Field>
                      <Field data-invalid={!field.state.meta.isValid}>
                        <FieldLabel htmlFor={`${id}-stateDate`}>
                          {m['sources.stateDate']()}
                        </FieldLabel>
                        <Input
                          id={`${id}-stateDate`}
                          type="date"
                          aria-invalid={!field.state.meta.isValid}
                          aria-describedby={
                            field.state.meta.isValid ? undefined : 'eli-statedate-error'
                          }
                          onBlur={field.handleBlur}
                          required
                          value={field.state.value}
                          onChange={event => field.handleChange(event.target.value)}
                        />
                      </Field>
                      {!field.state.meta.isValid && (
                        <FieldError id="eli-statedate-error">
                          {m['sources.eliInvalidStateDate']()}
                        </FieldError>
                      )}
                    </Field>
                  )}
                </form.Field>
                {mode === listedEliAmendments && (
                  <form.Field name="provisions">
                    {field => (
                      <Field>
                        <Field data-invalid={!field.state.meta.isValid}>
                          <FieldLabel htmlFor={`${id}-eliProvisionInput`}>
                            {m['sources.eliProvisionInput']()}
                          </FieldLabel>
                          <Textarea
                            id={`${id}-eliProvisionInput`}
                            required
                            placeholder={m['sources.eliProvisionExample']()}
                            aria-invalid={!field.state.meta.isValid}
                            aria-describedby={
                              field.state.meta.isValid ? undefined : 'eli-amendments-error'
                            }
                            onBlur={field.handleBlur}
                            value={field.state.value}
                            onChange={event => field.handleChange(event.target.value)}
                          />
                        </Field>
                        {!field.state.meta.isValid && (
                          <FieldError id="eli-amendments-error">
                            {m['sources.eliInvalidAmendments']()}
                          </FieldError>
                        )}
                      </Field>
                    )}
                  </form.Field>
                )}
              </>
            )
          }
        </form.Subscribe>
        <Button
          className="self-start"
          type="submit"
        >
          {m['sources.eliStart']()}
        </Button>
      </fieldset>
    </form>
  )
}
