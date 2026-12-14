import { getAuthErrorMessage } from '@inzpro/auth-client/error'
import { signInCodeLength } from '@inzpro/domain/modules/identity/sign-in-code'
import { identityKeys } from '@inzpro/queries/modules/identity/keys'
import { Button } from '@inzpro/ui/components/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@inzpro/ui/components/field'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@inzpro/ui/components/input-otp'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { Array, Schema } from 'effect'
import { REGEXP_ONLY_DIGITS } from 'input-otp'
import { LoaderCircle } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'
import { safeRedirectPath } from '~admin/utils/url'

import { signInWithCode } from '../actions'
import { verifyCodeRouteApi } from '../utils'

export const VerifyCodeForm = () => {
  const { email, redirect } = verifyCodeRouteApi.useSearch()
  const router = useRouter()

  const mutation = useMutation({
    mutationFn: async (otp: string, context) => {
      await signInWithCode({ email, otp })

      context.client.removeQueries({ queryKey: identityKeys.all })
    },
    mutationKey: ['signInWithCode'],
    onSuccess: () => router.navigate({ href: safeRedirectPath(redirect), replace: true }),
  })

  const form = useForm({
    defaultValues: { code: '' },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({
          code: Schema.String.check(
            Schema.isMinLength(1, { message: m['verifyCode.codeRequired']() }),
          ),
        }),
      ),
    },
    onSubmit: ({ value }) => {
      void toast.promise(mutation.mutateAsync(value.code), {
        loading: { title: m['verifyCode.verifying']() },
        success: { title: m['verifyCode.signedIn']() },
        error: (error: Error) => ({ title: getAuthErrorMessage(error, getLocale()) }),
      })
    },
  })

  const submit = () => void form.handleSubmit()

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()

    submit()
  }

  return (
    <form
      onSubmit={submitForm}
      noValidate
    >
      <FieldGroup className="items-center">
        <form.Field name="code">
          {field => {
            const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid

            const changeCode = (value: string) => field.handleChange(value)

            return (
              <Field
                data-invalid={isInvalid}
                className="w-fit items-center"
              >
                <FieldLabel htmlFor={field.name}>{m['verifyCode.code']()}</FieldLabel>
                <InputOTP
                  id={field.name}
                  name={field.name}
                  maxLength={signInCodeLength}
                  value={field.state.value}
                  onChange={changeCode}
                  pattern={REGEXP_ONLY_DIGITS}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  onComplete={submit}
                  disabled={mutation.isPending}
                >
                  <InputOTPGroup>
                    {Array.makeBy(signInCodeLength, index => (
                      <InputOTPSlot
                        key={index}
                        index={index}
                      />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
                {isInvalid && <FieldError>{field.state.meta.errors[0]?.message}</FieldError>}
              </Field>
            )
          }}
        </form.Field>

        <Button
          type="submit"
          disabled={mutation.isPending}
        >
          {mutation.isPending && <LoaderCircle className="animate-spin" />}
          {m['verifyCode.submit']()}
        </Button>
      </FieldGroup>
    </form>
  )
}
