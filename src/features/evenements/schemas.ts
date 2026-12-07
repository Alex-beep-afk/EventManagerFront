import { z } from 'zod'
import { dateDuJour } from '../../shared/lib/dates.ts'
import {
  collectionSchema,
  dateSchema,
  heureSchema,
  iriSchema,
  montantSaisiSchema,
  montantSchema,
  nullable,
  saisieOptionnelle,
  texteObligatoire,
  timestampSchema,
} from '../../shared/types/api.ts'

export const STATUTS_EVENEMENT = ['prevu', 'termine', 'annule'] as const
export const StatutEvenementSchema = z.enum(STATUTS_EVENEMENT)
export type StatutEvenement = z.infer<typeof StatutEvenementSchema>

export const LIBELLES_STATUT_EVENEMENT: Record<StatutEvenement, string> = {
  prevu: 'Prévu',
  termine: 'Terminé',
  annule: 'Annulé',
}

/** Événement tel que renvoyé par l'API (`chiffreAffaires` et `marge` calculés côté serveur). */
export const EvenementSchema = z.object({
  '@id': iriSchema,
  id: z.number().int().positive(),
  titre: z.string(),
  description: nullable(z.string()),
  dateDebut: dateSchema,
  dateFin: dateSchema,
  heureDebut: nullable(heureSchema),
  heureFin: nullable(heureSchema),
  organisateurNom: z.string(),
  organisateurContact: nullable(z.string()),
  lieu: z.string(),
  ville: z.string(),
  prix: montantSchema,
  coutRepas: montantSchema,
  coutDeplacement: montantSchema,
  coutHebergement: montantSchema,
  paiementCb: montantSchema,
  paiementEspeces: montantSchema,
  chiffreAffaires: montantSchema,
  marge: montantSchema,
  statut: StatutEvenementSchema,
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
})

export type Evenement = z.infer<typeof EvenementSchema>

export const EvenementCollectionSchema = collectionSchema(EvenementSchema)

/** Données saisies pour créer / modifier un événement (mêmes règles que le back). */
export const EvenementInputSchema = z
  .object({
    titre: texteObligatoire(),
    description: saisieOptionnelle(z.string().trim()),
    dateDebut: dateSchema,
    dateFin: dateSchema,
    heureDebut: saisieOptionnelle(heureSchema),
    heureFin: saisieOptionnelle(heureSchema),
    organisateurNom: texteObligatoire(),
    organisateurContact: saisieOptionnelle(z.string().trim().max(255, '255 caractères maximum.')),
    lieu: texteObligatoire(),
    ville: texteObligatoire(),
    prix: montantSaisiSchema,
    coutRepas: montantSaisiSchema,
    coutDeplacement: montantSaisiSchema,
    coutHebergement: montantSaisiSchema,
    paiementCb: montantSaisiSchema,
    paiementEspeces: montantSaisiSchema,
    statut: StatutEvenementSchema,
  })
  .refine(({ dateDebut, dateFin }) => dateFin >= dateDebut, {
    message: 'La date de fin doit être postérieure ou égale à la date de début.',
    path: ['dateFin'],
  })
  // Heure de début = 1er jour, heure de fin = dernier jour : un ordre n'est imposé que sur une seule journée.
  .refine(
    ({ dateDebut, dateFin, heureDebut, heureFin }) =>
      dateDebut !== dateFin || heureDebut === null || heureFin === null || heureFin > heureDebut,
    {
      message: 'L’heure de fin doit être après l’heure de début pour un événement d’une journée.',
      path: ['heureFin'],
    },
  )
  // Un événement terminé (fin avant aujourd'hui) ne peut plus être « Prévu ». Le jour même reste possible.
  .refine(({ statut, dateFin }) => statut !== 'prevu' || dateFin >= dateDuJour(), {
    message: 'Cet événement est déjà passé : choisis « Terminé » ou « Annulé ».',
    path: ['statut'],
  })

export type EvenementInput = z.output<typeof EvenementInputSchema>
