import { z } from 'zod'
import { dateSchema } from '../../shared/types/api.ts'
import { StatutEvenementSchema, type StatutEvenement } from './schemas.ts'

export const ORDRES_EVENEMENT = [
  'dateDebut:desc',
  'dateDebut:asc',
  'chiffreAffaires:desc',
  'chiffreAffaires:asc',
] as const
export type OrdreEvenement = (typeof ORDRES_EVENEMENT)[number]
export const ORDRE_PAR_DEFAUT: OrdreEvenement = 'dateDebut:desc'

export const LIBELLES_ORDRE_EVENEMENT: Record<OrdreEvenement, string> = {
  'dateDebut:desc': 'Date (récent → ancien)',
  'dateDebut:asc': 'Date (ancien → récent)',
  'chiffreAffaires:desc': 'CA (élevé → faible)',
  'chiffreAffaires:asc': 'CA (faible → élevé)',
}

/** Filtres de la liste, tous facultatifs. */
export interface EvenementFiltres {
  titre?: string
  ville?: string
  organisateurNom?: string
  statut?: StatutEvenement
  /** Bornes incluses sur `dateDebut`, format `YYYY-MM-DD`. */
  dateDebutApres?: string
  dateDebutAvant?: string
  ordre?: OrdreEvenement
}

// Une valeur d'URL invalide (lien bricolé, ancien format) est ignorée au lieu de casser la page.
const texte = z.string().trim().min(1).max(255).optional().catch(undefined)
const date = dateSchema.optional().catch(undefined)

const UrlSchema = z.object({
  titre: texte,
  ville: texte,
  organisateur: texte,
  statut: StatutEvenementSchema.optional().catch(undefined),
  apres: date,
  avant: date,
  tri: z.enum(ORDRES_EVENEMENT).optional().catch(undefined),
  page: z.coerce.number().int().min(1).catch(1),
})

/** Paramètres d'URL (`?ville=Lyon&page=2`) → filtres + page. */
export function lireFiltresUrl(params: URLSearchParams): { filtres: EvenementFiltres; page: number } {
  const url = UrlSchema.parse(Object.fromEntries(params))
  return {
    filtres: {
      titre: url.titre,
      ville: url.ville,
      organisateurNom: url.organisateur,
      statut: url.statut,
      dateDebutApres: url.apres,
      dateDebutAvant: url.avant,
      ordre: url.tri,
    },
    page: url.page,
  }
}

/** Filtres + page → paramètres d'URL (valeurs vides et valeurs par défaut omises). */
export function ecrireFiltresUrl(filtres: EvenementFiltres, page: number): URLSearchParams {
  const entrees: [string, string | undefined][] = [
    ['titre', filtres.titre?.trim()],
    ['ville', filtres.ville?.trim()],
    ['organisateur', filtres.organisateurNom?.trim()],
    ['statut', filtres.statut],
    ['apres', filtres.dateDebutApres],
    ['avant', filtres.dateDebutAvant],
    ['tri', filtres.ordre === ORDRE_PAR_DEFAUT ? undefined : filtres.ordre],
    ['page', page > 1 ? String(page) : undefined],
  ]
  const params = new URLSearchParams()
  for (const [cle, valeur] of entrees) {
    if (valeur !== undefined && valeur !== '') {
      params.set(cle, valeur)
    }
  }
  return params
}
