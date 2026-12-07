import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { getToken } from '../../shared/lib/authToken.ts'
import { apiUrl } from '../../test/handlers.ts'
import { renderWithProviders } from '../../test/renderWithProviders.tsx'
import { server } from '../../test/server.ts'
import { LoginForm } from './LoginForm.tsx'

function fakeJwt(claims: object): string {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '')
  return `${encode({ alg: 'none' })}.${encode(claims)}.signature`
}

describe('LoginForm', () => {
  it('enregistre le jeton quand les identifiants sont valides', async () => {
    const token = fakeJwt({ username: 'moi@exemple.fr', exp: Date.now() / 1000 + 3600 })
    server.use(http.post(apiUrl('/api/login'), () => HttpResponse.json({ token })))
    const { user } = renderWithProviders(<LoginForm />)

    await user.type(screen.getByLabelText('Email'), 'moi@exemple.fr')
    await user.type(screen.getByLabelText('Mot de passe'), 'motdepasse-solide')
    await user.click(screen.getByRole('button', { name: 'Se connecter' }))

    await expect.poll(getToken).toBe(token)
  })

  it('affiche une erreur claire quand les identifiants sont refusés', async () => {
    server.use(
      http.post(apiUrl('/api/login'), () =>
        HttpResponse.json({ code: 401, message: 'Invalid credentials.' }, { status: 401 }),
      ),
    )
    const { user } = renderWithProviders(<LoginForm />)

    await user.type(screen.getByLabelText('Email'), 'moi@exemple.fr')
    await user.type(screen.getByLabelText('Mot de passe'), 'mauvais')
    await user.click(screen.getByRole('button', { name: 'Se connecter' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Email ou mot de passe incorrect.')
    expect(screen.getByLabelText('Email')).toHaveValue('moi@exemple.fr')
    expect(getToken()).toBeNull()
  })

  it('valide les champs avant tout appel à l’API', async () => {
    const { user } = renderWithProviders(<LoginForm />)

    await user.type(screen.getByLabelText('Email'), 'pas-un-email')
    await user.click(screen.getByRole('button', { name: 'Se connecter' }))

    expect(await screen.findByText('Adresse email invalide.')).toBeInTheDocument()
    expect(screen.getByText('Mot de passe requis.')).toBeInTheDocument()
  })
})
