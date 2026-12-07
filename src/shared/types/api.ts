import { z } from 'zod'

/** IRI API Platform, ex. `/api/evenements/1`. */
export const iriSchema = z.string().startsWith('/api/')

/** Date au format strict de l'API : `YYYY-MM-DD`. */
export const dateSchema = z.iso.date({ error: 'Date invalide.' })

/** Heure au format strict de l'API : `HH:MM` (24 h, sans secondes). */
export const heureSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Heure invalide (format HH:MM).')

/** Horodatage ISO 8601 avec fuseau (`createdAt`, `updatedAt`). */
export const timestampSchema = z.iso.datetime({ offset: true })

/** Montant renvoyé par l'API : toujours 2 décimales, négatif possible pour une marge. */
export const montantSchema = z.string().regex(/^-?\d+\.\d{2}$/, 'Montant invalide')

/** Montant saisi : positif ou nul, 2 décimales max, plafond 99 999 999,99 (règle du back). */
export const montantSaisiSchema = z
  .string()
  .trim()
  .regex(/^\d{1,8}(\.\d{1,2})?$/, 'Montant invalide (ex. 12.50, 2 décimales max, point décimal)')

/** Texte obligatoire saisi : nettoyé des espaces, non vide, longueur max (règle du back). */
export function texteObligatoire(max = 255) {
  return z.string().trim().min(1, 'Champ obligatoire.').max(max, `${max} caractères maximum.`)
}

/** Champ de formulaire facultatif : une saisie vide (`''`) devient `null`. */
export function saisieOptionnelle<Schema extends z.ZodType>(schema: Schema) {
  return z.preprocess((value) => (value === '' || value === undefined ? null : value), schema.nullable())
}

/**
 * L'API omet les clés `null` des réponses : une clé absente devient `null`
 * pour que le front manipule un seul cas.
 */
export function nullable<Schema extends z.ZodType>(schema: Schema) {
  return schema.nullish().transform((value) => value ?? null)
}

/** Collection paginée JSON-LD (Hydra) : `member` = page courante, `totalItems` = total. */
export function collectionSchema<Item extends z.ZodType>(item: Item) {
  return z.object({
    member: z.array(item),
    totalItems: z.number().int().nonnegative(),
  })
}

export interface Collection<Item> {
  member: Item[]
  totalItems: number
}
