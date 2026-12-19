import { z } from 'zod'
import {
  collectionSchema,
  dateSchema,
  iriSchema,
  montantSaisiSchema,
  montantSchema,
  nullable,
  saisieOptionnelle,
  texteObligatoire,
  timestampSchema,
} from '../../shared/types/api.ts'

export const CANAUX_COMMANDE = ['evenement', 'site', 'instagram', 'facebook', 'tiktok', 'whatsapp', 'autre'] as const
export const CanalCommandeSchema = z.enum(CANAUX_COMMANDE)
export type CanalCommande = z.infer<typeof CanalCommandeSchema>

export const LIBELLES_CANAL_COMMANDE: Record<CanalCommande, string> = {
  evenement: 'Événement (stand)',
  site: 'Site',
  instagram: 'Instagram',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  whatsapp: 'WhatsApp',
  autre: 'Autre',
}

const ICONES_CANAL: Record<CanalCommande, string> = {
  evenement: '🎪',
  site: '🌐',
  instagram: '📸',
  facebook: '👥',
  tiktok: '🎵',
  whatsapp: '💬',
  autre: '✉️',
}

/** Libellé de canal précédé de son icône (listes, étiquettes). */
export function libelleCanal(canal: CanalCommande): string {
  return `${ICONES_CANAL[canal]} ${LIBELLES_CANAL_COMMANDE[canal]}`
}

export const STATUTS_COMMANDE = ['passee', 'faite', 'envoyee', 'recue'] as const
export const StatutCommandeSchema = z.enum(STATUTS_COMMANDE)
export type StatutCommande = z.infer<typeof StatutCommandeSchema>

export const LIBELLES_STATUT_COMMANDE: Record<StatutCommande, string> = {
  passee: 'Passée',
  faite: 'Faite',
  envoyee: 'Envoyée',
  recue: 'Reçue',
}

const STATUTS_AVEC_ENVOI: readonly StatutCommande[] = ['envoyee', 'recue']

/** Commande telle que renvoyée par l'API. */
export const CommandeSchema = z.object({
  '@id': iriSchema,
  id: z.number().int().positive(),
  canal: CanalCommandeSchema,
  evenement: nullable(iriSchema),
  dateCommande: dateSchema,
  statut: StatutCommandeSchema,
  clientNom: z.string(),
  article: z.string(),
  adresse: z.string(),
  telephone: z.string(),
  email: nullable(z.string()),
  description: nullable(z.string()),
  montant: nullable(montantSchema),
  dateEnvoi: nullable(dateSchema),
  numeroSuivi: nullable(z.string()),
  deadline: nullable(dateSchema),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
})

export type Commande = z.infer<typeof CommandeSchema>

export const CommandeCollectionSchema = collectionSchema(CommandeSchema)

/** Données saisies pour créer / modifier une commande (règles de `Commande::validerSelonCanal()`). */
export const CommandeInputSchema = z
  .object({
    canal: CanalCommandeSchema,
    evenement: saisieOptionnelle(iriSchema),
    // Ignorée par l'API pour une commande de stand (= date de début de l'événement).
    dateCommande: saisieOptionnelle(dateSchema),
    statut: StatutCommandeSchema,
    clientNom: texteObligatoire(),
    article: texteObligatoire(),
    adresse: texteObligatoire(500),
    telephone: texteObligatoire(30)
      .regex(/^\+?[\d\s.()-]+$/, 'Numéro de téléphone invalide.')
      .regex(/(?:\D*\d){6}/, 'Numéro de téléphone invalide (6 chiffres minimum).'),
    email: saisieOptionnelle(z.email('Adresse email invalide.').max(180, '180 caractères maximum.')),
    description: saisieOptionnelle(z.string().trim().max(10_000, '10 000 caractères maximum.')),
    montant: saisieOptionnelle(montantSaisiSchema),
    dateEnvoi: saisieOptionnelle(dateSchema),
    numeroSuivi: saisieOptionnelle(z.string().trim().max(100, '100 caractères maximum.')),
    deadline: saisieOptionnelle(dateSchema),
  })
  .superRefine((commande, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message })

    if (commande.canal === 'evenement') {
      if (commande.evenement === null) {
        issue('evenement', "L'événement est obligatoire pour une commande de stand.")
      }
    } else {
      if (commande.evenement !== null) {
        issue('evenement', 'Une commande en ligne ne doit pas être liée à un événement.')
      }
      if (commande.dateCommande === null) {
        issue('dateCommande', 'La date de commande est obligatoire pour une commande en ligne.')
      }
      if (commande.montant === null) {
        issue('montant', 'Le montant est obligatoire pour une commande en ligne (0 si offert).')
      }
    }

    if (STATUTS_AVEC_ENVOI.includes(commande.statut) && commande.dateEnvoi === null) {
      issue('dateEnvoi', "La date d'envoi est obligatoire pour une commande envoyée ou reçue.")
    }

    // Pour un stand, la date de commande vient de l'événement : vérification faite par l'API.
    const { dateCommande } = commande
    if (dateCommande !== null) {
      if (commande.dateEnvoi !== null && commande.dateEnvoi < dateCommande) {
        issue('dateEnvoi', "La date d'envoi ne peut pas précéder la date de commande.")
      }
      if (commande.deadline !== null && commande.deadline < dateCommande) {
        issue('deadline', 'La deadline ne peut pas précéder la date de commande.')
      }
    }
  })

export type CommandeInput = z.output<typeof CommandeInputSchema>

/**
 * Saisie → corps de requête. L'API refuse `dateCommande: null` (422 « should be of type string »)
 * alors que la valeur est ignorée pour une commande de stand : la clé est donc omise quand elle est vide.
 */
export function toCommandePayload<Input extends Partial<CommandeInput>>(input: Input) {
  const { dateCommande, ...rest } = input
  return dateCommande === null || dateCommande === undefined ? rest : { ...rest, dateCommande }
}

/** Nombre de commandes par IRI d'événement (commandes en ligne ignorées). */
export function compterParEvenement(commandes: Pick<Commande, 'evenement'>[]): Map<string, number> {
  const compteurs = new Map<string, number>()
  for (const { evenement } of commandes) {
    if (evenement !== null) {
      compteurs.set(evenement, (compteurs.get(evenement) ?? 0) + 1)
    }
  }
  return compteurs
}

/**
 * Événement proposé dans le formulaire et les filtres. Fourni par la page (cette feature ne dépend pas
 * de la feature événements) : seules les informations utiles ici.
 */
export interface EvenementOption {
  iri: string
  titre: string
  /** `YYYY-MM-DD` : date de commande des commandes prises sur ce stand. */
  dateDebut: string
  /** Texte affiché dans les listes déroulantes. */
  libelle: string
}

/**
 * Commande de stand : sa date de commande est la date de début de l'événement, inconnue du schéma de saisie.
 * La date d'envoi et la deadline ne peuvent pas la précéder (même règle que l'API).
 */
export function erreursDatesStand(
  commande: Pick<CommandeInput, 'canal' | 'dateEnvoi' | 'deadline'>,
  dateDebutEvenement: string | undefined,
): Record<string, string[]> {
  const erreurs: Record<string, string[]> = {}
  if (commande.canal !== 'evenement' || dateDebutEvenement === undefined) {
    return erreurs
  }
  if (commande.dateEnvoi !== null && commande.dateEnvoi < dateDebutEvenement) {
    erreurs.dateEnvoi = ['La date d’envoi ne peut pas précéder la date de commande (début de l’événement).']
  }
  if (commande.deadline !== null && commande.deadline < dateDebutEvenement) {
    erreurs.deadline = ['La deadline ne peut pas précéder la date de commande (début de l’événement).']
  }
  return erreurs
}
