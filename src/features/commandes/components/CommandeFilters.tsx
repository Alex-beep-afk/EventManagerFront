import { useState } from 'react'
import { Button } from '../../../shared/components/Button.tsx'
import { Field, SelectField } from '../../../shared/components/Field.tsx'
import { useDebouncedCallback } from '../../../shared/hooks/useDebouncedCallback.ts'
import {
  LIBELLES_ORDRE_COMMANDE,
  ORDRES_COMMANDE,
  ORDRE_COMMANDE_PAR_DEFAUT,
  evenementIdDepuisIri,
  evenementIri,
  type CommandeFiltres,
} from '../filtres.ts'
import {
  CANAUX_COMMANDE,
  LIBELLES_STATUT_COMMANDE,
  STATUTS_COMMANDE,
  libelleCanal,
  type EvenementOption,
  type StatutCommande,
} from '../schemas.ts'

interface CommandeFiltersProps {
  filtres: CommandeFiltres
  /** Nombre de commandes par statut, et total, pour les critères autres que le statut. */
  compteurs: Record<StatutCommande, number>
  total: number
  evenements: EvenementOption[]
  /** Reçoit uniquement les filtres modifiés. */
  onChange: (modifies: Partial<CommandeFiltres>) => void
  onReset: () => void
}

const DELAI_SAISIE_MS = 300

/** Valeur de formulaire → filtre (`''` = pas de filtre). */
function valeur<T extends string>(brute: string): T | undefined {
  return brute === '' ? undefined : (brute as T)
}

function Puce({
  libelle,
  nombre,
  actif,
  onSelect,
}: {
  libelle: string
  nombre: number
  actif: boolean
  onSelect: () => void
}) {
  return (
    <label
      className={`inline-flex cursor-pointer items-center gap-2 rounded-full border py-1 pr-1.5 pl-3 text-sm font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${
        actif ? 'border-primary bg-primary-soft' : 'border-line bg-surface hover:border-primary-border'
      }`}
    >
      <input type="radio" name="statut" checked={actif} onChange={onSelect} className="sr-only" />
      {libelle}
      <span
        className={`min-w-6 rounded-full px-1.5 text-center text-xs font-semibold tabular-nums ${
          actif ? 'bg-primary text-on-primary' : 'bg-neutral-soft text-muted'
        }`}
      >
        {nombre}
      </span>
    </label>
  )
}

export function CommandeFilters({ onReset, ...props }: CommandeFiltersProps) {
  // Recherche non contrôlée (saisie fluide) : la clé la recrée vide sur « Réinitialiser » et annule une saisie
  // en attente. Vide et non `filtres.clientNom` : l'URL n'est pas encore à jour à ce moment-là.
  const [resetKey, setResetKey] = useState(0)

  return (
    <FormulaireFiltres
      key={resetKey}
      {...props}
      rechercheInitiale={resetKey === 0 ? (props.filtres.clientNom ?? '') : ''}
      onReset={() => {
        setResetKey((key) => key + 1)
        onReset()
      }}
    />
  )
}

// Les listes sont contrôlées : un clic sur l'événement d'une carte change le filtre depuis l'URL.
function FormulaireFiltres({
  filtres,
  rechercheInitiale,
  compteurs,
  total,
  evenements,
  onChange,
  onReset,
}: CommandeFiltersProps & { rechercheInitiale: string }) {
  const onTexteChange = useDebouncedCallback(onChange, DELAI_SAISIE_MS)

  return (
    <form
      role="search"
      autoComplete="off"
      onSubmit={(event) => event.preventDefault()}
      className="grid grid-cols-1 gap-x-4 gap-y-3 border-b border-line bg-surface-2 px-5 py-4 sm:grid-cols-2 lg:grid-cols-[1.5fr_1.2fr_2fr_1.5fr_auto]"
    >
      <Field
        label="Destinataire"
        type="search"
        maxLength={255}
        placeholder="Nom du client"
        defaultValue={rechercheInitiale}
        onChange={(e) => onTexteChange({ clientNom: valeur(e.target.value.trim()) })}
      />
      <SelectField
        label="Canal"
        value={filtres.canal ?? ''}
        onChange={(e) => onChange({ canal: valeur(e.target.value) })}
      >
        <option value="">Tous les canaux</option>
        {CANAUX_COMMANDE.map((canal) => (
          <option key={canal} value={canal}>
            {libelleCanal(canal)}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Événement"
        value={filtres.evenementId === undefined ? '' : evenementIri(filtres.evenementId)}
        onChange={(e) => onChange({ evenementId: evenementIdDepuisIri(e.target.value) ?? undefined })}
      >
        <option value="">Tous les événements</option>
        {evenements.map((evenement) => (
          <option key={evenement.iri} value={evenement.iri}>
            {evenement.libelle}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Trier par"
        value={filtres.ordre ?? ORDRE_COMMANDE_PAR_DEFAUT}
        onChange={(e) => onChange({ ordre: valeur(e.target.value) })}
      >
        {ORDRES_COMMANDE.map((ordre) => (
          <option key={ordre} value={ordre}>
            {LIBELLES_ORDRE_COMMANDE[ordre]}
          </option>
        ))}
      </SelectField>
      <div className="flex items-end">
        <Button variant="ghost" onClick={onReset}>
          Réinitialiser
        </Button>
      </div>

      <fieldset className="col-span-full flex flex-wrap gap-2 pt-1">
        <legend className="sr-only">Statut</legend>
        <Puce
          libelle="Toutes"
          nombre={total}
          actif={filtres.statut === undefined}
          onSelect={() => onChange({ statut: undefined })}
        />
        {STATUTS_COMMANDE.map((statut) => (
          <Puce
            key={statut}
            libelle={LIBELLES_STATUT_COMMANDE[statut]}
            nombre={compteurs[statut]}
            actif={filtres.statut === statut}
            onSelect={() => onChange({ statut })}
          />
        ))}
      </fieldset>
    </form>
  )
}
