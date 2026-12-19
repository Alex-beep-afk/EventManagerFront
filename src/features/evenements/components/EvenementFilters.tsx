import { useState } from 'react'
import { Button } from '../../../shared/components/Button.tsx'
import { Field, SelectField } from '../../../shared/components/Field.tsx'
import { useDebouncedCallback } from '../../../shared/hooks/useDebouncedCallback.ts'
import { LIBELLES_ORDRE_EVENEMENT, ORDRES_EVENEMENT, ORDRE_PAR_DEFAUT, type EvenementFiltres } from '../filtres.ts'
import { LIBELLES_STATUT_EVENEMENT, STATUTS_EVENEMENT } from '../schemas.ts'

interface EvenementFiltersProps {
  filtres: EvenementFiltres
  /** Reçoit uniquement les filtres modifiés. */
  onChange: (modifies: Partial<EvenementFiltres>) => void
  onReset: () => void
}

const DELAI_SAISIE_MS = 300

/** Valeur de formulaire → filtre (`''` = pas de filtre). */
function valeur<T extends string>(brute: string): T | undefined {
  return brute === '' ? undefined : (brute as T)
}

export function EvenementFilters({ filtres, onChange, onReset }: EvenementFiltersProps) {
  // Champs non contrôlés : la clé les recrée vides sur « Réinitialiser » et annule une saisie en attente.
  // Vides et non `filtres` : l'URL n'est pas encore à jour au moment où ils sont recréés.
  const [resetKey, setResetKey] = useState(0)

  return (
    <FormulaireFiltres
      key={resetKey}
      filtres={resetKey === 0 ? filtres : {}}
      onChange={onChange}
      onReset={() => {
        setResetKey((key) => key + 1)
        onReset()
      }}
    />
  )
}

function FormulaireFiltres({ filtres, onChange, onReset }: EvenementFiltersProps) {
  const onTexteChange = useDebouncedCallback(onChange, DELAI_SAISIE_MS)

  return (
    <form
      role="search"
      autoComplete="off"
      onSubmit={(event) => event.preventDefault()}
      className="grid grid-cols-1 gap-x-4 gap-y-3 border-b border-line bg-surface-2 px-5 py-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <Field
        label="Titre"
        type="search"
        maxLength={255}
        defaultValue={filtres.titre ?? ''}
        onChange={(e) => onTexteChange({ titre: valeur(e.target.value.trim()) })}
      />
      <Field
        label="Ville"
        type="search"
        maxLength={255}
        defaultValue={filtres.ville ?? ''}
        onChange={(e) => onTexteChange({ ville: valeur(e.target.value.trim()) })}
      />
      <Field
        label="Organisateur"
        type="search"
        maxLength={255}
        defaultValue={filtres.organisateurNom ?? ''}
        onChange={(e) => onTexteChange({ organisateurNom: valeur(e.target.value.trim()) })}
      />
      <SelectField
        label="Statut"
        defaultValue={filtres.statut ?? ''}
        onChange={(e) => onChange({ statut: valeur(e.target.value) })}
      >
        <option value="">Tous</option>
        {STATUTS_EVENEMENT.map((statut) => (
          <option key={statut} value={statut}>
            {LIBELLES_STATUT_EVENEMENT[statut]}
          </option>
        ))}
      </SelectField>
      <Field
        label="Début après le"
        type="date"
        defaultValue={filtres.dateDebutApres ?? ''}
        onChange={(e) => onChange({ dateDebutApres: valeur(e.target.value) })}
      />
      <Field
        label="Début avant le"
        type="date"
        defaultValue={filtres.dateDebutAvant ?? ''}
        onChange={(e) => onChange({ dateDebutAvant: valeur(e.target.value) })}
      />
      <SelectField
        label="Trier par"
        defaultValue={filtres.ordre ?? ORDRE_PAR_DEFAUT}
        onChange={(e) => onChange({ ordre: valeur(e.target.value) })}
      >
        {ORDRES_EVENEMENT.map((ordre) => (
          <option key={ordre} value={ordre}>
            {LIBELLES_ORDRE_EVENEMENT[ordre]}
          </option>
        ))}
      </SelectField>
      <div className="flex items-end">
        <Button variant="ghost" onClick={onReset}>
          Réinitialiser
        </Button>
      </div>
    </form>
  )
}
