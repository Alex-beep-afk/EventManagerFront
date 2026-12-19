import type { KeyboardEvent } from 'react'

/** Champs où Entrée n'avance pas : la valeur se choisit, elle ne se tape pas d'une traite. */
const TYPES_SANS_AVANCE = new Set(['date', 'time', 'checkbox', 'radio'])

function estChamp(element: Element): element is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement {
  return (
    element instanceof HTMLInputElement ||
    element instanceof HTMLSelectElement ||
    element instanceof HTMLTextAreaElement
  )
}

/**
 * `onKeyDown` d'un formulaire long : Entrée n'enregistre jamais par accident, elle passe au champ suivant
 * (après le dernier, au bouton d'enregistrement). Ctrl+Entrée (Cmd sur Mac) enregistre depuis n'importe quel champ.
 * Zones de texte et listes gardent leur comportement natif.
 */
export function gererToucheEntree(event: KeyboardEvent<HTMLFormElement>): void {
  const cible = event.target as Element
  // `isComposing` : Entrée valide une saisie assistée (IME), pas le champ.
  if (event.key !== 'Enter' || event.nativeEvent.isComposing || !estChamp(cible)) {
    return
  }
  // `elements` contient aussi le bouton du pied de fenêtre, relié par son attribut `form`.
  const elements = [...event.currentTarget.elements]
  const enregistrer = elements.find(
    (element): element is HTMLButtonElement => element instanceof HTMLButtonElement && element.type === 'submit',
  )

  if (event.ctrlKey || event.metaKey) {
    event.preventDefault()
    // Clic sur le bouton plutôt que `requestSubmit()` : sans effet s'il est désactivé (enregistrement en cours).
    if (!event.repeat) {
      enregistrer?.click()
    }
    return
  }
  if (!(cible instanceof HTMLInputElement)) {
    return
  }
  event.preventDefault()
  if (event.repeat || TYPES_SANS_AVANCE.has(cible.type)) {
    return
  }
  const suivant = elements.slice(elements.indexOf(cible) + 1).find((element) => estChamp(element) && !element.disabled)
  const destination = (suivant as HTMLElement | undefined) ?? enregistrer
  destination?.focus()
  // Comme avec Tab : le contenu est sélectionné, prêt à être remplacé.
  if (destination instanceof HTMLInputElement) {
    destination.select()
  }
}
