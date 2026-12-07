import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router'
import { AuthProvider } from '../features/auth/AuthProvider.tsx'

interface Options {
  /** URL de départ, ex. `/evenements/1`. */
  route?: string
  /** Motif de route du composant testé, ex. `/evenements/:id` (pour `useParams`). */
  path?: string
  /** Routes supplémentaires (ex. destination d'une redirection). */
  routes?: RouteObject[]
}

/** Rend un composant avec les mêmes providers que l'application, isolés par test. */
export function renderWithProviders(ui: ReactElement, { route = '/', path = '*', routes = [] }: Options = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createMemoryRouter([{ path, element: ui }, ...routes], { initialEntries: [route] })

  const result = render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  )

  return { ...result, user: userEvent.setup(), queryClient, router }
}
