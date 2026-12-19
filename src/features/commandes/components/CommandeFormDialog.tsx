import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { z } from 'zod'
import { Button } from '../../../shared/components/Button.tsx'
import { Dialog } from '../../../shared/components/Dialog.tsx'
import { Field, SelectField, TextareaField } from '../../../shared/components/Field.tsx'
import { ApiError, getErrorMessage, type FieldErrors } from '../../../shared/lib/apiErrors.ts'
import { dateDuJour } from '../../../shared/lib/dates.ts'
import { formatDate } from '../../../shared/lib/format.ts'
import { toast } from '../../../shared/lib/toast.ts'
import { gererToucheEntree } from '../../../shared/lib/toucheEntree.ts'
import { useCreateCommande, useUpdateCommande } from '../queries.ts'
import {
  CANAUX_COMMANDE,
  CommandeInputSchema,
  LIBELLES_STATUT_COMMANDE,
  STATUTS_COMMANDE,
  erreursDatesStand,
  libelleCanal,
  type CanalCommande,
  type Commande,
  type EvenementOption,
} from '../schemas.ts'
import { estExpediee } from '../suivi.ts'

const CHAMPS = new Set<string>(Object.keys(CommandeInputSchema.shape))

/** Valeurs imposées à l'ouverture (création depuis un filtre, passage de statut refusé par l'API…). */
export type ValeursInitiales = Partial<Record<'canal' | 'evenement' | 'dateCommande' | 'statut' | 'dateEnvoi', string>>

/** Accepte la saisie française : `1 234,50` → `1234.50`. */
function normaliserMontant(valeur: string): string {
  return valeur.replace(/\s/g, '').replace(',', '.')
}

function lireSaisie(form: HTMLFormElement): Record<string, string> {
  const saisie: Record<string, string> = {}
  for (const [cle, valeur] of new FormData(form)) {
    saisie[cle] = typeof valeur === 'string' ? valeur : ''
  }
  saisie.montant = normaliserMontant(saisie.montant ?? '')
  return saisie
}

/** Erreurs API : celles d'un champ du formulaire vont sous le champ, les autres en message global. */
function repartirErreurs(fieldErrors: FieldErrors): { champs: FieldErrors; autres: string[] } {
  const champs: FieldErrors = {}
  const autres: string[] = []
  for (const [champ, messages] of Object.entries(fieldErrors)) {
    if (CHAMPS.has(champ)) {
      champs[champ] = messages
    } else {
      autres.push(...messages)
    }
  }
  return { champs, autres }
}

function focusPremiereErreur(form: HTMLFormElement, erreurs: FieldErrors): void {
  const premier = Object.keys(erreurs)[0]
  if (premier !== undefined) {
    form.querySelector<HTMLElement>(`[name="${CSS.escape(premier)}"]`)?.focus()
  }
}

function Groupe({ legende, children }: { legende: string; children: ReactNode }) {
  return (
    <fieldset className="mb-5 grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
      <legend className="mb-2.5 font-display text-[0.95rem] font-semibold">{legende}</legend>
      {children}
    </fieldset>
  )
}

interface CommandeFormDialogProps {
  /** `null` = création. */
  commande: Commande | null
  valeurs?: ValeursInitiales
  /** Erreurs à afficher dès l'ouverture (ex. passage de statut refusé par l'API). */
  erreursInitiales?: FieldErrors
  evenements: EvenementOption[]
  onClose: () => void
  onDelete: (commande: Commande) => void
}

export function CommandeFormDialog({
  commande,
  valeurs = {},
  erreursInitiales = {},
  evenements,
  onClose,
  onDelete,
}: CommandeFormDialogProps) {
  const formId = useId()
  const creation = useCreateCommande()
  const modification = useUpdateCommande()
  const enCours = creation.isPending || modification.isPending

  // Champs contrôlés : ils pilotent l'affichage (canal), les bornes de dates et le remplissage automatique.
  const [canal, setCanal] = useState<CanalCommande>(
    (valeurs.canal as CanalCommande | undefined) ?? commande?.canal ?? 'evenement',
  )
  const [evenement, setEvenement] = useState(valeurs.evenement ?? commande?.evenement ?? '')
  // Sur un stand, la date de commande vient de l'événement : elle n'est pas recopiée dans le champ.
  const [dateCommande, setDateCommande] = useState(
    valeurs.dateCommande ?? (commande !== null && commande.canal !== 'evenement' ? commande.dateCommande : ''),
  )
  const [dateEnvoi, setDateEnvoi] = useState(valeurs.dateEnvoi ?? commande?.dateEnvoi ?? '')
  const [erreurs, setErreurs] = useState<FieldErrors>(erreursInitiales)
  const [erreurGlobale, setErreurGlobale] = useState<string | null>(null)

  const surStand = canal === 'evenement'
  const evenementChoisi = evenements.find((option) => option.iri === evenement)
  // Une date d'envoi ou une deadline ne peut pas précéder la commande.
  const dateMin = (surStand ? evenementChoisi?.dateDebut : dateCommande) || undefined

  function handleInput(event: FormEvent<HTMLFormElement>) {
    const { name } = event.target as HTMLInputElement
    // L'erreur d'un champ disparaît dès qu'on le corrige.
    if (erreurs[name] !== undefined) {
      const { [name]: _corrige, ...reste } = erreurs
      setErreurs(reste)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Soumission gérée à la main (et non via `action`) : React réinitialiserait le formulaire
    // après l'action, et l'utilisateur perdrait sa saisie en cas d'erreur de l'API.
    event.preventDefault()
    const form = event.currentTarget
    setErreurGlobale(null)

    const parsed = CommandeInputSchema.safeParse(lireSaisie(form))
    const erreursSaisie: FieldErrors = parsed.success
      ? erreursDatesStand(parsed.data, evenementChoisi?.dateDebut)
      : (z.flattenError(parsed.error).fieldErrors as FieldErrors)
    if (!parsed.success || Object.keys(erreursSaisie).length > 0) {
      setErreurs(erreursSaisie)
      focusPremiereErreur(form, erreursSaisie)
      return
    }
    setErreurs({})

    const callbacks = {
      onSuccess: () => {
        toast(commande === null ? 'Commande enregistrée.' : 'Commande mise à jour.')
        onClose()
      },
      onError: (error: Error) => {
        if (error instanceof ApiError && Object.keys(error.fieldErrors).length > 0) {
          const { champs, autres } = repartirErreurs(error.fieldErrors)
          setErreurs(champs)
          setErreurGlobale(autres.length > 0 ? autres.join(' ') : null)
          focusPremiereErreur(form, champs)
        } else {
          setErreurGlobale(getErrorMessage(error))
        }
      },
    }

    if (commande === null) {
      creation.mutate(parsed.data, callbacks)
    } else {
      modification.mutate({ id: commande.id, input: parsed.data }, callbacks)
    }
  }

  return (
    <Dialog
      title={commande === null ? 'Nouvelle commande' : 'Modifier la commande'}
      onClose={onClose}
      footer={
        <>
          {commande !== null && (
            <span className="mr-auto">
              <Button variant="danger-ghost" onClick={() => onDelete(commande)}>
                Supprimer
              </Button>
            </span>
          )}
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form={formId} disabled={enCours}>
            {enCours ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={handleSubmit} onInput={handleInput} onKeyDown={gererToucheEntree}>
        {erreurGlobale !== null && (
          <p role="alert" className="mb-4 rounded-lg bg-danger-soft px-3 py-2.5 text-danger">
            {erreurGlobale}
          </p>
        )}

        <Groupe legende="Commande">
          <SelectField
            label="Canal *"
            name="canal"
            value={canal}
            onChange={(e) => setCanal(e.target.value as CanalCommande)}
            errors={erreurs.canal}
          >
            {CANAUX_COMMANDE.map((option) => (
              <option key={option} value={option}>
                {libelleCanal(option)}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Statut *"
            name="statut"
            defaultValue={valeurs.statut ?? commande?.statut ?? 'passee'}
            onChange={(e) => {
              // Passage à « envoyée » ou « reçue » : la date du jour est proposée si aucune n'est saisie.
              if (estExpediee(e.target.value as Commande['statut']) && dateEnvoi === '') {
                setDateEnvoi(dateDuJour())
              }
            }}
            errors={erreurs.statut}
          >
            {STATUTS_COMMANDE.map((statut) => (
              <option key={statut} value={statut}>
                {LIBELLES_STATUT_COMMANDE[statut]}
              </option>
            ))}
          </SelectField>

          {surStand ? (
            <SelectField
              label="Événement *"
              name="evenement"
              value={evenement}
              onChange={(e) => setEvenement(e.target.value)}
              errors={erreurs.evenement}
              hint={
                evenementChoisi !== undefined
                  ? `Date de commande : ${formatDate(evenementChoisi.dateDebut)} (début de l’événement)`
                  : undefined
              }
              fullWidth
            >
              <option value="">Choisir l’événement…</option>
              {evenements.map((option) => (
                <option key={option.iri} value={option.iri}>
                  {option.libelle}
                </option>
              ))}
            </SelectField>
          ) : (
            <Field
              label="Date de commande *"
              name="dateCommande"
              type="date"
              value={dateCommande}
              onChange={(e) => setDateCommande(e.target.value)}
              errors={erreurs.dateCommande}
            />
          )}

          <Field
            label="Article *"
            name="article"
            required
            maxLength={255}
            defaultValue={commande?.article}
            errors={erreurs.article}
          />
          <Field
            label={surStand ? 'Montant (€)' : 'Montant (€) *'}
            name="montant"
            inputMode="decimal"
            placeholder="0.00"
            defaultValue={commande?.montant ?? ''}
            hint={surStand ? 'Facultatif : déjà compté dans le CA de l’événement.' : undefined}
            errors={erreurs.montant}
          />
          <TextareaField
            label="Description / note"
            name="description"
            rows={2}
            maxLength={10_000}
            placeholder="Taille, couleur, personnalisation…"
            defaultValue={commande?.description ?? ''}
            errors={erreurs.description}
            fullWidth
          />
        </Groupe>

        <Groupe legende="Client">
          <Field
            label="Nom du client *"
            name="clientNom"
            required
            maxLength={255}
            autoComplete="off"
            defaultValue={commande?.clientNom}
            errors={erreurs.clientNom}
          />
          <Field
            label="Téléphone *"
            name="telephone"
            type="tel"
            required
            maxLength={30}
            placeholder="06 12 34 56 78"
            defaultValue={commande?.telephone}
            errors={erreurs.telephone}
          />
          <Field
            label="Email"
            name="email"
            type="email"
            maxLength={180}
            placeholder="client@exemple.com"
            defaultValue={commande?.email ?? ''}
            errors={erreurs.email}
            fullWidth
          />
          <TextareaField
            label="Adresse de livraison *"
            name="adresse"
            rows={2}
            required
            maxLength={500}
            defaultValue={commande?.adresse}
            errors={erreurs.adresse}
            fullWidth
          />
        </Groupe>

        <Groupe legende="Suivi">
          <Field
            label="Deadline"
            name="deadline"
            type="date"
            min={dateMin}
            defaultValue={commande?.deadline ?? ''}
            errors={erreurs.deadline}
          />
          <Field
            label="Date d’envoi"
            name="dateEnvoi"
            type="date"
            min={dateMin}
            value={dateEnvoi}
            onChange={(e) => setDateEnvoi(e.target.value)}
            errors={erreurs.dateEnvoi}
          />
          <Field
            label="Numéro de suivi"
            name="numeroSuivi"
            maxLength={100}
            autoComplete="off"
            defaultValue={commande?.numeroSuivi ?? ''}
            hint="Facultatif : à renseigner une fois le colis expédié."
            errors={erreurs.numeroSuivi}
            fullWidth
          />
        </Groupe>
      </form>
    </Dialog>
  )
}
