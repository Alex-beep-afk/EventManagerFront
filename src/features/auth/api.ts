import { z } from 'zod'
import { apiRequest } from '../../shared/lib/apiClient.ts'
import { ApiError } from '../../shared/lib/apiErrors.ts'

export const LoginInputSchema = z.object({
  email: z.email('Adresse email invalide.'),
  password: z.string().min(1, 'Mot de passe requis.'),
})

export type LoginInput = z.infer<typeof LoginInputSchema>

const LoginResponseSchema = z.object({ token: z.string().min(1) })

/** `POST /api/login` → JWT (valable 1 h, pas de refresh). */
export async function login(credentials: LoginInput): Promise<string> {
  try {
    const { token } = await apiRequest('/api/login', LoginResponseSchema, {
      method: 'POST',
      body: credentials,
      auth: false,
    })
    return token
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      throw new ApiError(401, 'Email ou mot de passe incorrect.', {}, { cause: error })
    }
    throw error
  }
}
