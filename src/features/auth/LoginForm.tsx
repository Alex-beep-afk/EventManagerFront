import { useActionState } from 'react'
import { z } from 'zod'
import { Button } from '../../shared/components/Button.tsx'
import { Field } from '../../shared/components/Field.tsx'
import { getErrorMessage, type FieldErrors } from '../../shared/lib/apiErrors.ts'
import { LoginInputSchema } from './api.ts'
import { useAuth } from './useAuth.ts'

interface LoginState {
  email: string
  error: string | null
  fieldErrors: FieldErrors
}

const INITIAL_STATE: LoginState = { email: '', error: null, fieldErrors: {} }

export function LoginForm() {
  const { login } = useAuth()

  async function submit(_previous: LoginState, formData: FormData): Promise<LoginState> {
    const email = String(formData.get('email') ?? '')
    const parsed = LoginInputSchema.safeParse({ email, password: formData.get('password') })
    if (!parsed.success) {
      return { email, error: null, fieldErrors: z.flattenError(parsed.error).fieldErrors }
    }

    try {
      // En cas de succès, le changement de jeton fait rediriger la page de login.
      await login(parsed.data)
      return INITIAL_STATE
    } catch (error) {
      return { email, error: getErrorMessage(error), fieldErrors: {} }
    }
  }

  const [state, formAction, isPending] = useActionState(submit, INITIAL_STATE)

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="username"
        required
        defaultValue={state.email}
        errors={state.fieldErrors.email}
      />
      <Field
        label="Mot de passe"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        errors={state.fieldErrors.password}
      />
      {state.error !== null && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2.5 text-danger">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={isPending} fullWidth>
        {isPending ? 'Connexion…' : 'Se connecter'}
      </Button>
    </form>
  )
}
