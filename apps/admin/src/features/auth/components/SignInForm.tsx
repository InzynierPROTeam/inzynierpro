import { getAuthErrorMessage } from '@inzpro/auth-client/error'
import { Email } from '@inzpro/domain/common/email'
import { Button } from '@inzpro/ui/components/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'

type SignInFormProps = {
  disabled: boolean
  isSending: boolean
  onSubmit: (email: string) => Promise<void>
}

export const SignInForm: React.FC<SignInFormProps> = ({ disabled, isSending, onSubmit }) => {
  const form = useForm({
    defaultValues: { email: '' },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({ email: Email.annotate({ message: m['signIn.invalidEmail']() }) }),
      ),
    },
    onSubmit: ({ value }) => {
      void toast.promise(onSubmit(value.email), {
        loading: { title: m['signIn.sendingCode']() },
        success: { title: m['signIn.codeSent']() },
        error: (error: Error) => ({ title: getAuthErrorMessage(error, getLocale()) }),
      })
    },
  })

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()

    void form.handleSubmit()
  }

  return (
    <form
      onSubmit={submitForm}
      noValidate
    >
      <FieldGroup>
        <form.Field name="email">
          {field => {
            const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid

            const changeEmail = (event: React.ChangeEvent<HTMLInputElement>) =>
              field.handleChange(event.target.value)

            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>{m['signIn.email']()}</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  type="email"
                  autoComplete="email"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={changeEmail}
                  aria-invalid={isInvalid}
                  placeholder={m['signIn.emailPlaceholder']()}
                  disabled={disabled}
                />
                {isInvalid && <FieldError>{field.state.meta.errors[0]?.message}</FieldError>}
              </Field>
            )
          }}
        </form.Field>

        <Button
          type="submit"
          disabled={disabled}
        >
          {isSending && <LoaderCircle className="animate-spin" />}
          {m['signIn.submit']()}
        </Button>
      </FieldGroup>
    </form>
  )
}
