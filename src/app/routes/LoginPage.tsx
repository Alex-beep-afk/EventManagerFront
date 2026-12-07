import { Navigate, useLocation } from 'react-router'
import { z } from 'zod'
import { LoginForm } from '../../features/auth/LoginForm.tsx'
import { useAuth } from '../../features/auth/useAuth.ts'
import { Brand } from '../../shared/components/Brand.tsx'

// `from` est posé par RequireAuth ; seul un chemin interne est accepté (pas de redirection externe).
const FromStateSchema = z.object({
  from: z
    .string()
    .startsWith('/')
    .refine((path) => !path.startsWith('//')),
})

export function LoginPage() {
  const { user } = useAuth()
  const location = useLocation()

  if (user !== null) {
    const state = FromStateSchema.safeParse(location.state)
    return <Navigate to={state.success ? state.data.from : '/'} replace />
  }

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <title>Connexion · AfroDreamz</title>
      <section className="w-full max-w-105 rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-8">
        <Brand size="lg">
          <div>
            <h1 className="text-[1.75rem] font-bold">AfroDreamz</h1>
            <p className="mt-0.5 text-muted">Historique &amp; rentabilité des événements</p>
          </div>
        </Brand>
        <div className="mt-7">
          <LoginForm />
        </div>
      </section>
    </main>
  )
}
