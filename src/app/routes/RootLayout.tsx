import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../../features/auth/useAuth.ts'
import { Brand } from '../../shared/components/Brand.tsx'
import { Button } from '../../shared/components/Button.tsx'

const NAVIGATION = [
  { to: '/evenements', label: 'Événements' },
  { to: '/commandes', label: 'Commandes' },
] as const

export function RootLayout() {
  const { user, logout } = useAuth()

  return (
    <>
      <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t-3 border-b border-t-primary border-b-line bg-surface/88 px-4 py-3 backdrop-blur-sm lg:flex-nowrap">
        <Brand>
          <strong>AfroDreamz Events</strong>
        </Brand>

        {/* Mobile : la navigation passe sous la marque, en pleine largeur. */}
        <nav aria-label="Navigation principale" className="order-3 w-full lg:order-none lg:mr-auto lg:ml-5 lg:w-auto">
          <ul className="flex gap-1">
            {NAVIGATION.map(({ to, label }) => (
              <li key={to} className="flex-1 lg:flex-none">
                <NavLink
                  to={to}
                  className="block rounded-lg px-3 py-1.5 text-center font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink aria-[current=page]:bg-primary-soft aria-[current=page]:font-semibold aria-[current=page]:text-primary-ink"
                >
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex min-w-0 items-center gap-3">
          <span className="hidden max-w-55 truncate text-muted sm:inline">{user?.email}</span>
          <Button variant="ghost" onClick={logout}>
            Déconnexion
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-300 px-4 pt-6 pb-12">
        <Outlet />
      </main>
    </>
  )
}
