import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useNombreCommandesParEvenement } from '../../../features/commandes/queries.ts'
import { ComparaisonAnnuelle } from '../../../features/evenements/components/ComparaisonAnnuelle.tsx'
import { EvenementCard } from '../../../features/evenements/components/EvenementCard.tsx'
import { EvenementFilters } from '../../../features/evenements/components/EvenementFilters.tsx'
import { EvenementFormDialog } from '../../../features/evenements/components/EvenementFormDialog.tsx'
import { EvenementKpis } from '../../../features/evenements/components/EvenementKpis.tsx'
import { EVENEMENTS_PAR_PAGE } from '../../../features/evenements/api.ts'
import { ecrireFiltresUrl, lireFiltresUrl, type EvenementFiltres } from '../../../features/evenements/filtres.ts'
import { useDeleteEvenement, useEvenements, useEvenementsTermines } from '../../../features/evenements/queries.ts'
import { calculerTotaux, comparerParAnnee } from '../../../features/evenements/rentabilite.ts'
import type { Evenement } from '../../../features/evenements/schemas.ts'
import { Button } from '../../../shared/components/Button.tsx'
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog.tsx'
import { Loader } from '../../../shared/components/Loader.tsx'
import { Pagination } from '../../../shared/components/Pagination.tsx'
import { Panel } from '../../../shared/components/Panel.tsx'
import { getErrorMessage } from '../../../shared/lib/apiErrors.ts'
import { pluriel } from '../../../shared/lib/format.ts'
import { toast } from '../../../shared/lib/toast.ts'
import { CommandesLink } from './CommandesLink.tsx'
import type { EvenementsOutletContext } from './outletContext.ts'

function MessageErreur({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 p-8 text-center text-danger">
      <p>{getErrorMessage(error)}</p>
      <Button variant="ghost" onClick={onRetry}>
        Réessayer
      </Button>
    </div>
  )
}

export function EvenementsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { filtres, page } = lireFiltresUrl(searchParams)
  const navigate = useNavigate()
  const location = useLocation()

  const liste = useEvenements(filtres, page)
  const termines = useEvenementsTermines(filtres)
  const commandesParEvenement = useNombreCommandesParEvenement().data

  // `null` = fermé, `'nouveau'` = création, sinon l'événement en cours de modification.
  const [edition, setEdition] = useState<Evenement | 'nouveau' | null>(null)
  const [aSupprimer, setASupprimer] = useState<Evenement | null>(null)
  const suppression = useDeleteEvenement()

  const pages = Math.max(1, Math.ceil((liste.data?.totalItems ?? 0) / EVENEMENTS_PAR_PAGE))
  const totaux = calculerTotaux(termines.data ?? [])
  const lignesAnnuelles = comparerParAnnee(termines.data ?? [])

  // Page devenue vide (suppression du dernier élément, filtre plus restrictif) : recul à la dernière page.
  const pageVide = liste.data !== undefined && !liste.isPlaceholderData && liste.data.member.length === 0 && page > 1
  useEffect(() => {
    if (pageVide) {
      setSearchParams((prev) => ecrireFiltresUrl(lireFiltresUrl(prev).filtres, pages), { replace: true })
    }
  }, [pageVide, pages, setSearchParams])

  // Lecture des paramètres les plus récents : les filtres texte arrivent après un délai.
  function changerFiltres(modifies: Partial<EvenementFiltres>) {
    setSearchParams((prev) => ecrireFiltresUrl({ ...lireFiltresUrl(prev).filtres, ...modifies }, 1))
  }

  function changerPage(nouvelle: number) {
    setSearchParams((prev) => ecrireFiltresUrl(lireFiltresUrl(prev).filtres, nouvelle))
    window.scrollTo({ top: 0 })
  }

  function ouvrirDetail(evenement: Evenement) {
    navigate({ pathname: `/evenements/${evenement.id}`, search: location.search })
  }

  function fermerDetail() {
    navigate({ pathname: '/evenements', search: location.search })
  }

  function confirmerSuppression() {
    if (aSupprimer === null) {
      return
    }
    const { id } = aSupprimer
    suppression.mutate(id, {
      onSuccess: () => {
        setASupprimer(null)
        toast('Événement supprimé.')
        if (location.pathname === `/evenements/${id}`) {
          fermerDetail()
        }
      },
      onError: (error) => toast(getErrorMessage(error), { erreur: true }),
    })
  }

  const nombreCommandesASupprimer = aSupprimer === null ? 0 : (commandesParEvenement?.get(aSupprimer['@id']) ?? 0)

  const outletContext: EvenementsOutletContext = {
    onEdit: setEdition,
    onDelete: setASupprimer,
    onCloseDetail: fermerDetail,
  }

  return (
    <>
      <title>Événements · AfroDreamz</title>
      <h1 className="sr-only">Événements</h1>

      <EvenementKpis totaux={totaux} />
      <p className="mt-1 mb-6 text-[0.85rem] text-muted">
        Indicateurs calculés sur les événements <strong>terminés</strong> correspondant aux filtres.
      </p>

      <Panel title="Comparaison par année">
        {termines.error ? (
          <MessageErreur error={termines.error} onRetry={() => termines.refetch()} />
        ) : termines.isPending ? (
          <Loader />
        ) : (
          <ComparaisonAnnuelle lignes={lignesAnnuelles} />
        )}
      </Panel>

      <Panel title="Événements" actions={<Button onClick={() => setEdition('nouveau')}>+ Nouvel événement</Button>}>
        <EvenementFilters
          filtres={filtres}
          onChange={changerFiltres}
          onReset={() => setSearchParams(new URLSearchParams())}
        />

        {liste.error ? (
          <MessageErreur error={liste.error} onRetry={() => liste.refetch()} />
        ) : liste.isPending ? (
          <Loader />
        ) : liste.data.member.length === 0 ? (
          <p className="p-8 text-center text-muted">Aucun événement ne correspond aux filtres.</p>
        ) : (
          <>
            <div
              aria-live="polite"
              aria-busy={liste.isPlaceholderData}
              className={`grid grid-cols-1 gap-3 p-3.5 transition-opacity sm:grid-cols-[repeat(auto-fill,minmax(300px,1fr))] sm:gap-4 sm:p-5 ${liste.isPlaceholderData ? 'pointer-events-none opacity-50' : ''}`}
            >
              {liste.data.member.map((evenement) => (
                <EvenementCard
                  key={evenement.id}
                  evenement={evenement}
                  commandes={
                    commandesParEvenement !== undefined && (
                      <CommandesLink evenement={evenement} nombre={commandesParEvenement.get(evenement['@id']) ?? 0} />
                    )
                  }
                  onOpen={() => ouvrirDetail(evenement)}
                  onEdit={() => setEdition(evenement)}
                  onDelete={() => setASupprimer(evenement)}
                />
              ))}
            </div>
            <Pagination page={page} pages={pages} onChange={changerPage} />
          </>
        )}
      </Panel>

      {/* Tiroir de détail (/evenements/:id). */}
      <Outlet context={outletContext} />

      {edition !== null && (
        <EvenementFormDialog
          evenement={edition === 'nouveau' ? null : edition}
          onClose={() => setEdition(null)}
          onSaved={() => {
            // Modification lancée depuis le tiroir : il se ferme avec le formulaire.
            if (edition !== 'nouveau' && location.pathname === `/evenements/${edition.id}`) {
              fermerDetail()
            }
          }}
        />
      )}

      {aSupprimer !== null && (
        <ConfirmDialog
          title="Supprimer l’événement ?"
          message={`« ${aSupprimer.titre} » sera définitivement supprimé${
            nombreCommandesASupprimer > 0
              ? `, ainsi que ${pluriel(nombreCommandesASupprimer, 'commande liée', 'commandes liées')}`
              : ''
          }. Cette action est irréversible.`}
          pending={suppression.isPending}
          onConfirm={confirmerSuppression}
          onClose={() => setASupprimer(null)}
        />
      )}
    </>
  )
}
