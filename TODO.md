# Tests à faire dans le navigateur

À suivre dans l'ordre : les données créées au début servent ensuite. Utiliser des noms commençant par « TEST » pour tout
supprimer facilement à la fin. C'est la base de dev réelle : ne pas modifier les vraies données.

## Préparation

- [x] PostgreSQL démarré (`Get-Service postgresql-x64-18`)
- [x] Back lancé : `symfony serve` dans `AfroDreamzEventManagerBack`
- [x] Front lancé : `npm run dev`, puis ouvrir `http://localhost:5173`
- [x] Console du navigateur ouverte (F12) : aucune erreur rouge inattendue pendant les tests

## 1. Connexion

- [x] Sans être connecté, ouvrir `/commandes` : redirection vers la page de connexion
- [x] Mauvais mot de passe : message d'erreur, l'email reste rempli
- [x] Bons identifiants : arrivée sur la page demandée, email affiché en haut à droite
- [x] Recharger la page (F5) : toujours connecté
- [x] « Déconnexion » : retour à la page de connexion

## 2. Événements : création

**TEST A, passé, sur une journée**

- [x] « + Nouvel événement », puis « Enregistrer » sans rien remplir : erreurs sous les champs obligatoires
- [x] Cocher « Événement sur une seule journée » : il ne reste qu'un champ « Date »
- [x] Date passée avec le statut « Prévu » : refusé, message sous « Statut »
- [x] Heure de fin avant l'heure de début : refusé, message sous « Heure de fin »
- [x] Emplacement `100`, repas `15,50`, déplacement `20`, CB `250,50`, espèces `100` : l'aperçu affiche un CA de
      350,50 € et une marge de 215,00 €
- [x] Corriger (statut « Terminé », 10:00 à 18:00) et enregistrer : « Événement créé. », la carte affiche les horaires

**TEST B, futur, sur plusieurs jours**

- [x] Date de fin avant la date de début : refusé
- [x] Laisser les deux heures vides et enregistrer en « Prévu » : accepté, la carte affiche le nombre de jours

## 3. Événements : consultation et modification

- [x] Les indicateurs et la comparaison par année comptent TEST A, mais pas TEST B
- [x] Clic sur la carte TEST A : le tiroir s'ouvre avec horaires, coûts et marge corrects
- [x] Recharger avec le tiroir ouvert : il se rouvre sur le même événement
- [x] Échap ou ✕ : le tiroir se ferme, les filtres sont conservés
- [x] Modifier TEST A (CB à `300`) : la carte, le tiroir et les indicateurs se mettent à jour sans recharger
- [x] Vider les deux heures de TEST A et enregistrer : les horaires disparaissent de la carte
- [x] Filtres titre, ville, organisateur, statut, dates et tri : la liste et l'URL changent
- [x] Recharger avec des filtres actifs : ils sont conservés
- [x] « Réinitialiser » : champs vidés, liste complète

## 4. Commandes : création

**Sur un stand**

- [x] Carte TEST A, « + Ajouter » : le formulaire s'ouvre avec TEST A déjà choisi et sa date de commande affichée
- [x] Enregistrer sans montant, client « TEST Awa » : accepté
- [x] Retour sur Événements : la carte TEST A indique « 1 commande passée », et « Voir → » filtre bien ses commandes

**En ligne**

- [x] « + Nouvelle commande », canal Instagram : le champ événement laisse place à la date de commande
- [x] Enregistrer sans montant ni date : les deux sont refusés
- [x] Téléphone `123` et email `abc` : refusés
- [x] Deadline avant la date de commande : refusée
- [x] Client « TEST Léa », commande datée d'il y a 10 jours, deadline hier, montant `45,90` : la carte indique
      « En retard de 1 jour »

## 5. Commandes : suivi

- [x] Le résumé sous le titre compte les retards et les ventes en ligne (45,90 € de TEST Léa inclus)
- [x] TEST Léa, bouton « → Faite » : le badge et les compteurs des puces changent
- [x] Puis « → Envoyée » : la carte indique « Envoyée le » avec la date du jour, et n'est plus en retard
- [x] Puis « → Reçue » : le bouton de statut suivant disparaît
- [x] Créer une commande « TEST Futur » sur TEST B, la passer en « Faite » puis « → Envoyée » : refusé car l'événement n'a
      pas commencé, le formulaire s'ouvre avec l'erreur sous « Date d'envoi »
- [x] Puces de statut, destinataire, canal, événement et tri : la liste et l'URL changent
- [x] Clic sur le nom de l'événement d'une carte : la liste est filtrée sur cet événement
- [x] Liens téléphone et email : ils ouvrent l'application d'appel ou de messagerie

## 6. Affichage et erreurs

- [x] Largeur mobile (F12, mode appareil, environ 375 px) : navigation, cartes, formulaires et tiroir utilisables, sans
      défilement horizontal de la page
- [x] Windows en thème sombre : textes et badges lisibles sur les deux pages
- [x] Clavier seul (Tab, Entrée, Échap) : ouvrir une carte, remplir un formulaire et le fermer, avec un focus visible
- [x] Arrêter le back et recharger : message d'erreur clair, puis « Réessayer » fonctionne une fois le back relancé

## 7. Nettoyage

- [x] Supprimer TEST Léa : confirmation demandée, puis la carte disparaît
- [x] Supprimer TEST A : la confirmation annonce « 1 commande liée », et TEST Awa disparaît aussi des commandes
- [x] Supprimer TEST B, avec sa commande TEST Futur

## Problèmes trouvés

<!-- Page, action faite, résultat obtenu, résultat attendu -->

### Page liste des événements

- [x] Après réinitialisation des filtres, champs non vidés (corrigé aussi sur la page Commandes)
- [x] Après une modification, le tiroir se ferme en même temps que la fenêtre (il reste ouvert si on annule)

### Création / modification de commande

- [x] Champ « Numéro de suivi » (texte libre, facultatif), affiché sur la carte
- [x] Entrée n'enregistre plus : passage au champ suivant, Ctrl+Entrée pour enregistrer (formulaire événement aussi)
- [x] Sélection de texte qui déborde de la fenêtre : elle ne se ferme plus (appui et relâchement en dehors requis)
- [x] Résumé : cumul des commandes sur stand et total, à côté des ventes en ligne
