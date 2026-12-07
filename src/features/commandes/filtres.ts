import { z } from 'zod'
import { CanalCommandeSchema, StatutCommandeSchema, type CanalCommande, type StatutCommande } from './schemas.ts'

export const ORDRES_COMMANDE = ['deadline:asc', 'dateCommande:desc'] as const
export type OrdreCommande = (typeof ORDRES_COMMANDE)[number]
export const ORDRE_COMMANDE_PAR_DEFAUT: OrdreCommande = 'deadline:asc'

export const LIBELLES_ORDRE_COMMANDE: Record<OrdreCommande, string> = {
  'deadline:asc': 'Deadline la plus proche',
  'dateCommande:desc': 'Date de commande (récent → ancien)',
}

/** Filtres de la liste. Le statut est filtré côté navigateur (compteurs par statut sur les puces). */
export interface CommandeFiltres {
  clientNom?: string
  canal?: CanalCommande
  evenementId?: number
  statut?: StatutCommande
  ordre?: OrdreCommande
}

/** IRI d'un événement à partir de son identifiant (format des relations de l'API). */
export function evenementIri(id: number): string {
  return `/api/evenements/${id}`
}

/** Identifiant d'un événement à partir de son IRI, `null` si l'IRI n'est pas celle d'un événement. */
export function evenementIdDepuisIri(iri: string): number | null {
  const match = /^\/api\/evenements\/(\d+)$/.exec(iri)
  return match ? Number(match[1]) : null
}

// Une valeur d'URL invalide (lien bricolé, ancien format) est ignorée au lieu de casser la page.
const UrlSchema = z.object({
  client: z.string().trim().min(1).max(255).optional().catch(undefined),
  canal: CanalCommandeSchema.optional().catch(undefined),
  evenement: z.coerce.number().int().positive().optional().catch(undefined),
  statut: StatutCommandeSchema.optional().catch(undefined),
  tri: z.enum(ORDRES_COMMANDE).optional().catch(undefined),
  nouvelle: z.literal('1').optional().catch(undefined),
})

/** `?evenement=3&nouvelle=1` → filtres + demande d'ouverture du formulaire de création. */
export function lireFiltresUrl(params: URLSearchParams): { filtres: CommandeFiltres; nouvelle: boolean } {
  const url = UrlSchema.parse(Object.fromEntries(params))
  return {
    filtres: {
      clientNom: url.client,
      canal: url.canal,
      evenementId: url.evenement,
      statut: url.statut,
      ordre: url.tri,
    },
    nouvelle: url.nouvelle === '1',
  }
}

/** Filtres → paramètres d'URL (valeurs vides et par défaut omises ; `nouvelle` n'est jamais réécrit). */
export function ecrireFiltresUrl(filtres: CommandeFiltres): URLSearchParams {
  const entrees: [string, string | undefined][] = [
    ['client', filtres.clientNom?.trim()],
    ['canal', filtres.canal],
    ['evenement', filtres.evenementId?.toString()],
    ['statut', filtres.statut],
    ['tri', filtres.ordre === ORDRE_COMMANDE_PAR_DEFAUT ? undefined : filtres.ordre],
  ]
  const params = new URLSearchParams()
  for (const [cle, valeur] of entrees) {
    if (valeur !== undefined && valeur !== '') {
      params.set(cle, valeur)
    }
  }
  return params
}
