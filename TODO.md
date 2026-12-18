# Tests à faire dans le navigateur

À suivre dans l'ordre : les données créées au début servent ensuite. Utiliser des noms commençant par « TEST » pour tout
supprimer facilement à la fin. C'est la base de dev réelle : ne pas modifier les vraies données.

## Préparation

- [ ] PostgreSQL démarré (`Get-Service postgresql-x64-18`)
- [ ] Back lancé : `symfony serve` dans `AfroDreamzEventManagerBack`
- [ ] Front lancé : `npm run dev`, puis ouvrir `http://localhost:5173`
- [ ] Console du navigateur ouverte (F12) : aucune erreur rouge inattendue pendant les tests

## 1. Connexion

- [ ] Sans être connecté, ouvrir `/commandes` : redirection vers la page de connexion
- [ ] Mauvais mot de passe : message d'erreur, l'email reste rempli
- [ ] Bons identifiants : arrivée sur la page demandée, email affiché en haut à droite
- [ ] Recharger la page (F5) : toujours connecté
- [ ] « Déconnexion » : retour à la page de connexion

## 2. Événements : création

**TEST A, passé, sur une journée**

- [ ] « + Nouvel événement », puis « Enregistrer » sans rien remplir : erreurs sous les champs obligatoires
- [ ] Cocher « Événement sur une seule journée » : il ne reste qu'un champ « Date »
- [ ] Date passée avec le statut « Prévu » : refusé, message sous « Statut »
- [ ] Heure de fin avant l'heure de début : refusé, message sous « Heure de fin »
- [ ] Emplacement `100`, repas `15,50`, déplacement `20`, CB `250,50`, espèces `100` : l'aperçu affiche un CA de
      350,50 € et une marge de 215,00 €
- [ ] Corriger (statut « Terminé », 10:00 à 18:00) et enregistrer : « Événement créé. », la carte affiche les horaires

**TEST B, futur, sur plusieurs jours**

- [ ] Date de fin avant la date de début : refusé
- [ ] Laisser les deux heures vides et enregistrer en « Prévu » : accepté, la carte affiche le nombre de jours

## 3. Événements : consultation et modification

- [ ] Les indicateurs et la comparaison par année comptent TEST A, mais pas TEST B
- [ ] Clic sur la carte TEST A : le tiroir s'ouvre avec horaires, coûts et marge corrects
- [ ] Recharger avec le tiroir ouvert : il se rouvre sur le même événement
- [ ] Échap ou ✕ : le tiroir se ferme, les filtres sont conservés
- [ ] Modifier TEST A (CB à `300`) : la carte, le tiroir et les indicateurs se mettent à jour sans recharger
- [ ] Vider les deux heures de TEST A et enregistrer : les horaires disparaissent de la carte
- [ ] Filtres titre, ville, organisateur, statut, dates et tri : la liste et l'URL changent
- [ ] Recharger avec des filtres actifs : ils sont conservés
- [ ] « Réinitialiser » : champs vidés, liste complète

## 4. Commandes : création

**Sur un stand**

- [ ] Carte TEST A, « + Ajouter » : le formulaire s'ouvre avec TEST A déjà choisi et sa date de commande affichée
- [ ] Enregistrer sans montant, client « TEST Awa » : accepté
- [ ] Retour sur Événements : la carte TEST A indique « 1 commande passée », et « Voir → » filtre bien ses commandes

**En ligne**

- [ ] « + Nouvelle commande », canal Instagram : le champ événement laisse place à la date de commande
- [ ] Enregistrer sans montant ni date : les deux sont refusés
- [ ] Téléphone `123` et email `abc` : refusés
- [ ] Deadline avant la date de commande : refusée
- [ ] Client « TEST Léa », commande datée d'il y a 10 jours, deadline hier, montant `45,90` : la carte indique
      « En retard de 1 jour »

## 5. Commandes : suivi

- [ ] Le résumé sous le titre compte les retards et les ventes en ligne (45,90 € de TEST Léa inclus)
- [ ] TEST Léa, bouton « → Faite » : le badge et les compteurs des puces changent
- [ ] Puis « → Envoyée » : la carte indique « Envoyée le » avec la date du jour, et n'est plus en retard
- [ ] Puis « → Reçue » : le bouton de statut suivant disparaît
- [ ] Créer une commande « TEST Futur » sur TEST B, la passer en « Faite » puis « → Envoyée » : refusé car l'événement n'a
      pas commencé, le formulaire s'ouvre avec l'erreur sous « Date d'envoi »
- [ ] Puces de statut, destinataire, canal, événement et tri : la liste et l'URL changent
- [ ] Clic sur le nom de l'événement d'une carte : la liste est filtrée sur cet événement
- [ ] Liens téléphone et email : ils ouvrent l'application d'appel ou de messagerie

## 6. Affichage et erreurs

- [ ] Largeur mobile (F12, mode appareil, environ 375 px) : navigation, cartes, formulaires et tiroir utilisables, sans
      défilement horizontal de la page
- [ ] Windows en thème sombre : textes et badges lisibles sur les deux pages
- [ ] Clavier seul (Tab, Entrée, Échap) : ouvrir une carte, remplir un formulaire et le fermer, avec un focus visible
- [ ] Arrêter le back et recharger : message d'erreur clair, puis « Réessayer » fonctionne une fois le back relancé

## 7. Nettoyage

- [ ] Supprimer TEST Léa : confirmation demandée, puis la carte disparaît
- [ ] Supprimer TEST A : la confirmation annonce « 1 commande liée », et TEST Awa disparaît aussi des commandes
- [ ] Supprimer TEST B, avec sa commande TEST Futur

## Problèmes trouvés

<!-- Page, action faite, résultat obtenu, résultat attendu -->
