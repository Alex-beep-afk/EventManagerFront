import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { z } from 'zod'
import { Button } from '../../../shared/components/Button.tsx'
import { Dialog } from '../../../shared/components/Dialog.tsx'
import { Field, SelectField, TextareaField } from '../../../shared/components/Field.tsx'
import { ApiError, getErrorMessage, type FieldErrors } from '../../../shared/lib/apiErrors.ts'
import { formatCentimes } from '../../../shared/lib/format.ts'
import { toast } from '../../../shared/lib/toast.ts'
import { gererToucheEntree } from '../../../shared/lib/toucheEntree.ts'
import { useCreateEvenement, useUpdateEvenement } from '../queries.ts'
import { calculerApercu, type SaisieMontants } from '../rentabilite.ts'
import {
  EvenementInputSchema,
  LIBELLES_STATUT_EVENEMENT,
  STATUTS_EVENEMENT,
  type Evenement,
  type EvenementInput,
} from '../schemas.ts'

const MONTANTS = ['prix', 'coutRepas', 'coutDeplacement', 'coutHebergement', 'paiementCb', 'paiementEspeces'] as const
const CHAMPS = new Set<string>(Object.keys(EvenementInputSchema.shape))

/** Accepte la saisie française : `1 234,50` → `1234.50`. */
function normaliserMontant(valeur: string): string {
  return valeur.replace(/\s/g, '').replace(',', '.')
}

/** `unJour` : la date de fin (champ masqué) est celle du début. */
function lireSaisie(form: HTMLFormElement, unJour: boolean): Record<string, string> {
  const saisie: Record<string, string> = {}
  for (const [cle, valeur] of new FormData(form)) {
    saisie[cle] = typeof valeur === 'string' ? valeur : ''
  }
  for (const cle of MONTANTS) {
    saisie[cle] = normaliserMontant(saisie[cle] ?? '')
  }
  if (unJour) {
    saisie.dateFin = saisie.dateDebut ?? ''
  }
  return saisie
}

function saisieMontants(saisie: Record<string, string>): SaisieMontants {
  return Object.fromEntries(MONTANTS.map((cle) => [cle, saisie[cle] ?? ''])) as SaisieMontants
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

interface EvenementFormDialogProps {
  /** `null` = création. */
  evenement: Evenement | null
  onClose: () => void
  /** Après un enregistrement réussi, en plus de `onClose`. */
  onSaved?: () => void
}

export function EvenementFormDialog({ evenement, onClose, onSaved }: EvenementFormDialogProps) {
  const formId = useId()
  const creation = useCreateEvenement()
  const modification = useUpdateEvenement()
  const enCours = creation.isPending || modification.isPending

  const [erreurs, setErreurs] = useState<FieldErrors>({})
  const [unJour, setUnJour] = useState(evenement !== null && evenement.dateDebut === evenement.dateFin)
  const [erreurGlobale, setErreurGlobale] = useState<string | null>(null)
  const [apercu, setApercu] = useState(() =>
    calculerApercu({
      prix: evenement?.prix ?? '0',
      coutRepas: evenement?.coutRepas ?? '0',
      coutDeplacement: evenement?.coutDeplacement ?? '0',
      coutHebergement: evenement?.coutHebergement ?? '0',
      paiementCb: evenement?.paiementCb ?? '0',
      paiementEspeces: evenement?.paiementEspeces ?? '0',
    }),
  )

  function handleInput(event: FormEvent<HTMLFormElement>) {
    const { name } = event.target as HTMLInputElement
    // L'erreur d'un champ disparaît dès qu'on le corrige.
    if (erreurs[name] !== undefined) {
      const { [name]: _corrige, ...reste } = erreurs
      setErreurs(reste)
    }
    if ((MONTANTS as readonly string[]).includes(name)) {
      setApercu(calculerApercu(saisieMontants(lireSaisie(event.currentTarget, unJour))))
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Soumission gérée à la main (et non via `action`) : React réinitialiserait le formulaire
    // après l'action, et l'utilisateur perdrait sa saisie en cas d'erreur de l'API.
    event.preventDefault()
    const form = event.currentTarget
    setErreurGlobale(null)

    const parsed = EvenementInputSchema.safeParse(lireSaisie(form, unJour))
    if (!parsed.success) {
      const fieldErrors = z.flattenError(parsed.error).fieldErrors as FieldErrors
      setErreurs(fieldErrors)
      focusPremiereErreur(form, fieldErrors)
      return
    }
    setErreurs({})

    const callbacks = {
      onSuccess: () => {
        toast(evenement === null ? 'Événement créé.' : 'Événement mis à jour.')
        onClose()
        onSaved?.()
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

    const input: EvenementInput = parsed.data
    if (evenement === null) {
      creation.mutate(input, callbacks)
    } else {
      modification.mutate({ id: evenement.id, input }, callbacks)
    }
  }

  return (
    <Dialog
      title={evenement === null ? 'Nouvel événement' : 'Modifier l’événement'}
      onClose={onClose}
      footer={
        <>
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

        <Groupe legende="Événement">
          <Field
            label="Titre *"
            name="titre"
            required
            maxLength={255}
            defaultValue={evenement?.titre}
            errors={erreurs.titre}
            fullWidth
          />
          <TextareaField
            label="Description / notes"
            name="description"
            rows={3}
            maxLength={10_000}
            placeholder="Emplacement, météo, affluence…"
            defaultValue={evenement?.description ?? ''}
            errors={erreurs.description}
            fullWidth
          />
          <SelectField
            label="Statut *"
            name="statut"
            defaultValue={evenement?.statut ?? 'prevu'}
            errors={erreurs.statut}
          >
            {STATUTS_EVENEMENT.map((statut) => (
              <option key={statut} value={statut}>
                {LIBELLES_STATUT_EVENEMENT[statut]}
              </option>
            ))}
          </SelectField>
        </Groupe>

        <Groupe legende="Dates & lieu">
          <label className="col-span-full mb-1 inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={unJour} onChange={(event) => setUnJour(event.target.checked)} />
            Événement sur une seule journée
          </label>
          <Field
            label={unJour ? 'Date *' : 'Date de début *'}
            name="dateDebut"
            type="date"
            required
            defaultValue={evenement?.dateDebut}
            errors={erreurs.dateDebut}
            fullWidth={unJour}
          />
          {!unJour && (
            <Field
              label="Date de fin *"
              name="dateFin"
              type="date"
              required
              defaultValue={evenement?.dateFin}
              errors={erreurs.dateFin}
            />
          )}
          <Field
            label={unJour ? 'Heure de début' : 'Heure de début (1er jour)'}
            name="heureDebut"
            type="time"
            defaultValue={evenement?.heureDebut ?? ''}
            errors={erreurs.heureDebut}
          />
          <Field
            label={unJour ? 'Heure de fin' : 'Heure de fin (dernier jour)'}
            name="heureFin"
            type="time"
            defaultValue={evenement?.heureFin ?? ''}
            errors={erreurs.heureFin}
          />
          <Field
            label="Lieu *"
            name="lieu"
            required
            maxLength={255}
            defaultValue={evenement?.lieu}
            errors={erreurs.lieu}
          />
          <Field
            label="Ville *"
            name="ville"
            required
            maxLength={255}
            defaultValue={evenement?.ville}
            errors={erreurs.ville}
          />
        </Groupe>

        <Groupe legende="Organisateur">
          <Field
            label="Nom *"
            name="organisateurNom"
            required
            maxLength={255}
            defaultValue={evenement?.organisateurNom}
            errors={erreurs.organisateurNom}
          />
          <Field
            label="Contact"
            name="organisateurContact"
            maxLength={255}
            placeholder="Email, téléphone…"
            defaultValue={evenement?.organisateurContact ?? ''}
            errors={erreurs.organisateurContact}
          />
        </Groupe>

        <Groupe legende="Finances (€)">
          {(
            [
              ['prix', 'Prix de l’emplacement *'],
              ['coutRepas', 'Repas *'],
              ['coutDeplacement', 'Déplacement *'],
              ['coutHebergement', 'Hébergement *'],
              ['paiementCb', 'Paiements CB *'],
              ['paiementEspeces', 'Paiements espèces *'],
            ] as const
          ).map(([name, label]) => (
            <Field
              key={name}
              label={label}
              name={name}
              inputMode="decimal"
              placeholder="0.00"
              defaultValue={evenement?.[name] ?? '0.00'}
              errors={erreurs[name]}
            />
          ))}
          <div className="col-span-full flex items-center justify-between rounded-lg border border-dashed border-line bg-surface-2 px-3.5 py-2.5">
            <span>Chiffre d’affaires (CB + espèces)</span>
            <strong className="font-display text-[1.05rem] tabular-nums">
              {formatCentimes(apercu.chiffreAffaires)}
            </strong>
          </div>
          <div
            className={`col-span-full mt-1 flex items-center justify-between rounded-lg px-3.5 py-3 ${apercu.marge < 0 ? 'bg-danger-soft text-danger' : 'bg-success-soft'}`}
          >
            <span>Marge estimée</span>
            <strong className="font-display text-[1.15rem] tabular-nums">{formatCentimes(apercu.marge)}</strong>
          </div>
        </Groupe>
      </form>
    </Dialog>
  )
}
