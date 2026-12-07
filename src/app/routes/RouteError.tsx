import { isRouteErrorResponse, Link, useRouteError } from 'react-router'

export function RouteError() {
  const error = useRouteError()
  const isNotFound = isRouteErrorResponse(error) && error.status === 404

  if (!isNotFound) {
    console.error(error)
  }

  const title = isNotFound ? 'Page introuvable' : 'Une erreur est survenue'

  return (
    <div role="alert" className="grid min-h-[50vh] place-items-center p-4">
      <title>{`${title} · AfroDreamz`}</title>
      <section className="w-full max-w-105 rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
        <h1 className="mb-2 text-[1.75rem] font-bold">{title}</h1>
        <p className="mb-6 text-muted">
          {isNotFound ? "Cette page n'existe pas." : 'Recharge la page. Si le problème persiste, reviens à l’accueil.'}
        </p>
        <Link to="/" className="font-medium text-primary-ink underline underline-offset-2">
          Retour à l’accueil
        </Link>
      </section>
    </div>
  )
}
