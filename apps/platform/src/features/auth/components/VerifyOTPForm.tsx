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
import { Schema, Array } from 'effect'
import { REGEXP_ONLY_DIGITS } from 'input-otp'
import { LoaderCircle } from 'lucide-react'
import { safeRedirectPath } from '~platform/utils/redirect'

import { signInEmailOtp } from '../actions'
import type { SignInEmailOtpReq } from '../types/request'
import { verifyOTPPageRouteApi } from '../utils'

const verifyOTPSchema = Schema.Struct({
  code: Schema.String.pipe(
    Schema.check(Schema.isMinLength(1, { message: 'Wpisz kod weryfikacyjny.' })),
  ),
})

export const VerifyOTPForm = () => {
  const { email, redirect } = verifyOTPPageRouteApi.useSearch()
  const router = useRouter()

  const signInEmailOtpMutation = useMutation({
    mutationFn: async (data: SignInEmailOtpReq, context) => {
      await signInEmailOtp(data)

      context.client.removeQueries({ queryKey: identityKeys.all })
    },
    mutationKey: ['signInEmailOtp'],
    onSuccess: () =>
      router.navigate({
        href: safeRedirectPath(redirect),
        replace: true,
      }),
  })

  const form = useForm({
    onSubmit: ({ value }) => {
      void toast.promise(
        signInEmailOtpMutation.mutateAsync({
          otp: value.code,
          email,
        }),
        {
          loading: { title: 'Weryfikacja kodu...' },
          success: { title: 'Zalogowano pomyślnie.' },
          error: (error: Error) => ({
            title: 'Ups! Coś poszło nie tak.',
            description: getAuthErrorMessage(error),
          }),
        },
      )
    },
    defaultValues: {
      code: '',
    },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(verifyOTPSchema),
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
      <FieldGroup className="items-center">
        <form.Field name="code">
          {field => {
            const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid

            return (
              <Field
                data-invalid={isInvalid}
                className="w-fit items-center"
              >
                <FieldLabel htmlFor={field.name}>Kod weryfikacyjny</FieldLabel>
                <InputOTP
                  id={field.name}
                  name={field.name}
                  maxLength={signInCodeLength}
                  value={field.state.value}
                  onChange={value => field.handleChange(value)}
                  pattern={REGEXP_ONLY_DIGITS}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  onComplete={() => form.handleSubmit()}
                  disabled={signInEmailOtpMutation.isPending}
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
          disabled={signInEmailOtpMutation.isPending}
        >
          {signInEmailOtpMutation.isPending && <LoaderCircle className="animate-spin" />}
          Zaloguj się
        </Button>
      </FieldGroup>
    </form>
  )
}
