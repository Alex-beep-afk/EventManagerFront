import { createBrowserRouter, Navigate } from 'react-router'
import { RequireAuth } from '../features/auth/RequireAuth.tsx'
import { Loader } from '../shared/components/Loader.tsx'
import { RootLayout } from './routes/RootLayout.tsx'
import { RouteError } from './routes/RouteError.tsx'

// Les pages sont chargées à la demande : chaque écran est un chunk séparé.
export const router = createBrowserRouter([
  {
    ErrorBoundary: RouteError,
    HydrateFallback: Loader,
    children: [
      {
        path: 'login',
        lazy: () => import('./routes/LoginPage.tsx').then((m) => ({ Component: m.LoginPage })),
      },
      {
        Component: RequireAuth,
        children: [
          {
            Component: RootLayout,
            children: [
              {
                // Boundary sous le layout : une erreur de page garde la navigation affichée.
                ErrorBoundary: RouteError,
                children: [
                  // Pas de tableau de bord (cf. maquette) : indicateurs et comparaison annuelle sont sur Événements.
                  { index: true, element: <Navigate to="/evenements" replace /> },
                  {
                    path: 'evenements',
                    lazy: () =>
                      import('./routes/evenements/EvenementsPage.tsx').then((m) => ({
                        Component: m.EvenementsPage,
                      })),
                    children: [
                      {
                        // Tiroir de détail affiché par-dessus la liste : URL partageable, filtres conservés.
                        path: ':id',
                        lazy: () =>
                          import('./routes/evenements/EvenementDetailPage.tsx').then((m) => ({
                            Component: m.EvenementDetailPage,
                          })),
                      },
                    ],
                  },
                  {
                    path: 'commandes',
                    lazy: () =>
                      import('./routes/commandes/CommandesPage.tsx').then((m) => ({ Component: m.CommandesPage })),
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
])
