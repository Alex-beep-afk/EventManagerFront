import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { CommandeCard } from '../../../features/commandes/components/CommandeCard.tsx'
import { CommandeFilters } from '../../../features/commandes/components/CommandeFilters.tsx'
import {
  CommandeFormDialog,
  type ValeursInitiales,
} from '../../../features/commandes/components/CommandeFormDialog.tsx'
import {
  ecrireFiltresUrl,
  evenementIdDepuisIri,
  evenementIri,
  lireFiltresUrl,
  type CommandeFiltres,
} from '../../../features/commandes/filtres.ts'
import { useDeleteCommande, useToutesCommandes, useUpdateCommande } from '../../../features/commandes/queries.ts'
import { LIBELLES_STATUT_COMMANDE, type Commande, type EvenementOption } from '../../../features/commandes/schemas.ts'
import { compterParStatut, resumerCommandes, statutSuivant } from '../../../features/commandes/suivi.ts'
import { useTousEvenements } from '../../../features/evenements/queries.ts'
import { Button } from '../../../shared/components/Button.tsx'
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog.tsx'
import { Loader } from '../../../shared/components/Loader.tsx'
import { Panel } from '../../../shared/components/Panel.tsx'
import { ApiError, getErrorMessage, type FieldErrors } from '../../../shared/lib/apiErrors.ts'
import { dateDuJour } from '../../../shared/lib/dates.ts'
import { formatCentimes, formatDate, pluriel } from '../../../shared/lib/format.ts'
import { toast } from '../../../shared/lib/toast.ts'

interface Formulaire {
  commande: Commande | null
  valeurs?: ValeursInitiales
  erreurs?: FieldErrors
}

/**
 * Valeurs d'une nouvelle commande selon les filtres : filtrée sur un événement → rattachée à cet événement ;
 * filtrée sur un canal en ligne → ce canal, datée du jour.
 */
function valeursNouvelleCommande(filtres: CommandeFiltres): ValeursInitiales {
  if (filtres.evenementId !== undefined) {
    return { canal: 'evenement', evenement: evenementIri(filtres.evenementId) }
  }
  if (filtres.canal !== undefined && filtres.canal !== 'evenement') {
    return { canal: filtres.canal, dateCommande: dateDuJour() }
  }
  return { canal: 'evenement' }
}

function resume(commandes: Commande[], aujourdhui: string): string {
  const { nombre, enRetard, nombreEnLigne, nombreSurStand, ventesEnLigne, ventesSurStand } = resumerCommandes(
    commandes,
    aujourdhui,
  )
  return [
    pluriel(nombre, 'commande', 'commandes'),
    enRetard > 0 ? `${enRetard} en retard` : null,
    nombreEnLigne > 0 ? `${formatCentimes(ventesEnLigne)} de ventes en ligne` : null,
    nombreSurStand > 0 ? `${formatCentimes(ventesSurStand)} sur stand` : null,
    // Avec une seule provenance, le total répéterait le montant précédent.
    nombreEnLigne > 0 && nombreSurStand > 0 ? `${formatCentimes(ventesEnLigne + ventesSurStand)} au total` : null,
  ]
    .filter(Boolean)
    .join(' · ')
}

export function CommandesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { filtres, nouvelle } = lireFiltresUrl(searchParams)
  const { statut, ...criteres } = filtres
  const aujourdhui = dateDuJour()

  const liste = useToutesCommandes(criteres)
  const tousEvenements = useTousEvenements().data ?? []
  const evenements: EvenementOption[] = tousEvenements.map((e) => ({
    iri: e['@id'],
    titre: e.titre,
    dateDebut: e.dateDebut,
    libelle: `${formatDate(e.dateDebut)} · ${e.titre} (${e.ville})`,
  }))
  const evenementsParIri = new Map(evenements.map((e) => [e.iri, e]))

  // Lien « + Ajouter » d'une carte événement (`?nouvelle=1`) : formulaire ouvert d'emblée.
  const [formulaire, setFormulaire] = useState<Formulaire | null>(() =>
    nouvelle ? { commande: null, valeurs: valeursNouvelleCommande(filtres) } : null,
  )
  const [aSupprimer, setASupprimer] = useState<Commande | null>(null)
  const avancement = useUpdateCommande()
  const suppression = useDeleteCommande()

  // `nouvelle` est retiré de l'URL : un rechargement ne rouvre pas le formulaire.
  useEffect(() => {
    if (nouvelle) {
      setSearchParams((prev) => ecrireFiltresUrl(lireFiltresUrl(prev).filtres), { replace: true })
    }
  }, [nouvelle, setSearchParams])

  const commandes = liste.data ?? []
  const affichees = statut === undefined ? commandes : commandes.filter((c) => c.statut === statut)

  // Lecture des paramètres les plus récents : la recherche texte arrive après un délai.
  function changerFiltres(modifies: Partial<CommandeFiltres>) {
    setSearchParams((prev) => ecrireFiltresUrl({ ...lireFiltresUrl(prev).filtres, ...modifies }))
  }

  /** Statut suivant en un clic ; passage à « envoyée » sans date d'envoi : date du jour. */
  function avancer(commande: Commande) {
    const suivant = statutSuivant(commande.statut)
    if (suivant === null) {
      return
    }
    const input = {
      statut: suivant,
      ...(suivant === 'envoyee' && commande.dateEnvoi === null ? { dateEnvoi: aujourdhui } : {}),
    }
    avancement.mutate(
      { id: commande.id, input },
      {
        onSuccess: () =>
          toast(`Commande de ${commande.clientNom} : ${LIBELLES_STATUT_COMMANDE[suivant].toLowerCase()}.`),
        onError: (error) => {
          // Refus de l'API (ex. date d'envoi manquante) : le formulaire s'ouvre pour corriger.
          if (error instanceof ApiError && Object.keys(error.fieldErrors).length > 0) {
            setFormulaire({ commande, valeurs: input, erreurs: error.fieldErrors })
          } else {
            toast(getErrorMessage(error), { erreur: true })
          }
        },
      },
    )
  }

  function confirmerSuppression() {
    if (aSupprimer === null) {
      return
    }
    suppression.mutate(aSupprimer.id, {
      onSuccess: () => {
        if (formulaire?.commande?.id === aSupprimer.id) {
          setFormulaire(null)
        }
        setASupprimer(null)
        toast('Commande supprimée.')
      },
      onError: (error) => toast(getErrorMessage(error), { erreur: true }),
    })
  }

  return (
    <>
      <title>Commandes · AfroDreamz</title>
      <h1 className="sr-only">Commandes</h1>

      <Panel
        title="Commandes clients"
        subtitle={liste.data !== undefined ? resume(affichees, aujourdhui) : undefined}
        actions={
          <Button onClick={() => setFormulaire({ commande: null, valeurs: valeursNouvelleCommande(filtres) })}>
            + Nouvelle commande
          </Button>
        }
      >
        <CommandeFilters
          filtres={filtres}
          compteurs={compterParStatut(commandes)}
          total={commandes.length}
          evenements={evenements}
          onChange={changerFiltres}
          onReset={() => setSearchParams(new URLSearchParams())}
        />

        {liste.error ? (
          <div role="alert" className="flex flex-col items-center gap-3 p-8 text-center text-danger">
            <p>{getErrorMessage(liste.error)}</p>
            <Button variant="ghost" onClick={() => liste.refetch()}>
              Réessayer
            </Button>
          </div>
        ) : liste.isPending ? (
          <Loader />
        ) : affichees.length === 0 ? (
          <p className="p-8 text-center text-muted">Aucune commande ne correspond aux filtres.</p>
        ) : (
          <div
            aria-live="polite"
            aria-busy={liste.isPlaceholderData}
            className={`grid grid-cols-1 gap-3 p-3.5 transition-opacity sm:grid-cols-[repeat(auto-fill,minmax(320px,1fr))] sm:gap-4 sm:p-5 ${liste.isPlaceholderData ? 'pointer-events-none opacity-50' : ''}`}
          >
            {affichees.map((commande) => {
              const evenement = commande.evenement === null ? undefined : evenementsParIri.get(commande.evenement)
              const evenementId = commande.evenement === null ? null : evenementIdDepuisIri(commande.evenement)
              return (
                <CommandeCard
                  key={commande.id}
                  commande={commande}
                  evenement={
                    commande.canal !== 'evenement' || tousEvenements.length === 0
                      ? undefined
                      : evenement === undefined || evenementId === null
                        ? null
                        : {
                            titre: evenement.titre,
                            href: `/commandes?${ecrireFiltresUrl({ ...filtres, evenementId }).toString()}`,
                          }
                  }
                  aujourdhui={aujourdhui}
                  avancementEnCours={avancement.isPending && avancement.variables.id === commande.id}
                  onEdit={() => setFormulaire({ commande })}
                  onAdvance={() => avancer(commande)}
                  onDelete={() => setASupprimer(commande)}
                />
              )
            })}
          </div>
        )}
      </Panel>

      {formulaire !== null && (
        <CommandeFormDialog
          // Nouvelle clé à chaque ouverture : le formulaire repart de ses valeurs initiales.
          key={`${formulaire.commande?.id ?? 'nouvelle'}-${JSON.stringify(formulaire.valeurs ?? {})}`}
          commande={formulaire.commande}
          valeurs={formulaire.valeurs}
          erreursInitiales={formulaire.erreurs}
          evenements={evenements}
          onClose={() => setFormulaire(null)}
          onDelete={setASupprimer}
        />
      )}

      {aSupprimer !== null && (
        <ConfirmDialog
          title="Supprimer la commande ?"
          message={`La commande de « ${aSupprimer.clientNom} » sera définitivement supprimée. Cette action est irréversible.`}
          pending={suppression.isPending}
          onConfirm={confirmerSuppression}
          onClose={() => setASupprimer(null)}
        />
      )}
    </>
  )
}
