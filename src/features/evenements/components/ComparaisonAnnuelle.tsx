import { formatCentimes } from '../../../shared/lib/format.ts'
import type { LigneAnnuelle } from '../rentabilite.ts'

const CELLULE = 'border-b border-line px-3 py-2.5 sm:px-5'
const ENTETE = `${CELLULE} text-left text-xs font-semibold tracking-wide text-muted uppercase`

function couleur(marge: number): string {
  return marge < 0 ? 'text-danger' : marge > 0 ? 'text-success' : ''
}

/** Tableau CA / coûts / marge par année, avec une barre proportionnelle à la marge. */
export function ComparaisonAnnuelle({ lignes }: { lignes: LigneAnnuelle[] }) {
  const margeMax = Math.max(1, ...lignes.map((ligne) => Math.abs(ligne.marge)))

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse [&_tbody_tr:last-child_td]:border-b-0">
        <thead>
          <tr>
            <th className={ENTETE}>Année</th>
            <th className={`${ENTETE} text-right`}>Événements</th>
            <th className={`${ENTETE} text-right`}>CA</th>
            <th className={`${ENTETE} text-right max-sm:hidden`}>Coûts</th>
            <th className={`${ENTETE} text-right`}>Marge</th>
            <th className={`${ENTETE} max-sm:hidden`}>Marge / év.</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {lignes.length === 0 ? (
            <tr>
              <td colSpan={6} className="p-8 text-center text-muted">
                Aucun événement terminé pour ces filtres.
              </td>
            </tr>
          ) : (
            lignes.map((ligne) => (
              <tr key={ligne.annee}>
                <td className={CELLULE}>
                  <strong>{ligne.annee}</strong>
                </td>
                <td className={`${CELLULE} text-right`}>{ligne.nombre}</td>
                <td className={`${CELLULE} text-right`}>{formatCentimes(ligne.chiffreAffaires)}</td>
                <td className={`${CELLULE} text-right max-sm:hidden`}>{formatCentimes(ligne.couts)}</td>
                <td className={`${CELLULE} text-right ${couleur(ligne.marge)}`}>
                  <strong>{formatCentimes(ligne.marge)}</strong>
                </td>
                <td className={`${CELLULE} max-sm:hidden`}>
                  <div
                    title={`${formatCentimes(Math.round(ligne.marge / ligne.nombre))} / événement`}
                    className="h-2 min-w-20 overflow-hidden rounded-full bg-surface-2"
                  >
                    <span
                      className={`block h-full rounded-full ${ligne.marge < 0 ? 'bg-danger' : 'bg-success'}`}
                      style={{ width: `${Math.round((Math.abs(ligne.marge) / margeMax) * 100)}%` }}
                    />
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
