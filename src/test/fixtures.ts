/** Événement au format JSON de l'API (clés `null` omises, montants en chaînes). */
export function unEvenementApi(surcharge: Record<string, unknown> = {}) {
  const id = typeof surcharge.id === 'number' ? surcharge.id : 1
  return {
    '@id': `/api/evenements/${id}`,
    '@type': 'Evenement',
    id,
    titre: 'Festival Afro',
    dateDebut: '2026-06-13',
    dateFin: '2026-06-14',
    organisateurNom: 'Asso Kanaga',
    lieu: 'Parc de la Tête d’Or',
    ville: 'Lyon',
    prix: '150.00',
    coutRepas: '30.50',
    coutDeplacement: '45.00',
    coutHebergement: '0.00',
    paiementCb: '620.00',
    paiementEspeces: '200.00',
    chiffreAffaires: '820.00',
    marge: '594.50',
    statut: 'termine',
    createdAt: '2026-11-29T13:29:38+01:00',
    updatedAt: '2026-11-29T13:29:38+01:00',
    ...surcharge,
  }
}

export function uneCollection(membres: unknown[]) {
  return { member: membres, totalItems: membres.length }
}

/** Commande au format JSON de l'API (par défaut : prise sur le stand de l'événement 1). */
export function uneCommandeApi(surcharge: Record<string, unknown> = {}) {
  const id = typeof surcharge.id === 'number' ? surcharge.id : 1
  return {
    '@id': `/api/commandes/${id}`,
    '@type': 'Commande',
    id,
    canal: 'evenement',
    evenement: '/api/evenements/1',
    dateCommande: '2026-06-13',
    statut: 'passee',
    clientNom: 'Awa Diallo',
    article: 'Robe wax',
    adresse: '1 rue Test, Lyon',
    telephone: '06 12 34 56 78',
    createdAt: '2026-11-29T13:29:38+01:00',
    updatedAt: '2026-11-29T13:29:38+01:00',
    ...surcharge,
  }
}
