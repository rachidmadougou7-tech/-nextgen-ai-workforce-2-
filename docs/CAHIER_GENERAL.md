# NEXTGEN AI WORKFORCE — Cahier général

Version : 1.0  
Statut : spécification initiale — aucune fonctionnalité n'est déclarée opérationnelle tant qu'elle n'a pas été développée et testée.

## 1. Vision
Créer un environnement de travail multi-agents capable de recevoir une mission en langage naturel, de la planifier, de la déléguer à des spécialistes, de contrôler les résultats et de conserver l'historique du travail.

Le premier projet pilote est NOVA CITY. NEXTGEN AI WORKFORCE reste un projet distinct de StoryForge Studio.

## 2. Objectifs
- Centraliser les missions, projets, tâches, décisions, fichiers, versions et livrables.
- Coordonner plusieurs agents spécialisés depuis un Workforce Manager.
- Vérifier les résultats avant de les présenter comme terminés.
- Fonctionner sur une interface adaptée à un iPhone.
- Privilégier les solutions gratuites et open source. Budget initial autorisé : 0 FCFA.
- Garder une architecture modulaire, indépendante des fournisseurs d'IA.

## 3. Organisation des agents
### Workforce Manager
Reçoit la mission, clarifie les objectifs si nécessaire, établit un plan, attribue les tâches, suit les dépendances, contrôle les résultats et prépare le rapport final.

### Software Engineer
Conçoit, développe, documente et maintient le code. Il travaille par changements limités et vérifiables.

### Web Researcher
Recherche des informations, compare les sources, distingue les faits des hypothèses et fournit les références.

### 3D Architect
Prépare les concepts, plans, spécifications spatiales et directives de modélisation 3D.

### Quality Assurance
Définit les critères d'acceptation, teste les livrables, consigne les défauts et vérifie les corrections.

### Knowledge Manager
Organise les documents, décisions, versions, références et comptes rendus de chaque projet.

## 4. Cycle standard d'une mission
1. Réception et reformulation de la mission.
2. Identification du projet, du résultat attendu et des contraintes.
3. Décomposition en tâches et dépendances.
4. Attribution aux spécialistes concernés.
5. Exécution et conservation des résultats intermédiaires.
6. Contrôle qualité et correction des défauts.
7. Rapport présentant les livrables, limites et éléments non vérifiés.
8. Archivage des décisions et de l'historique.

Aucune mission ne doit être déclarée terminée sans vérification adaptée à son type.

## 5. Espaces de projet
Chaque projet possède au minimum :
- une présentation et des objectifs ;
- un cahier des charges ;
- une liste de tâches et leur statut ;
- les décisions et changements approuvés ;
- les fichiers et livrables ;
- les versions et sauvegardes ;
- les tests, défauts et rapports ;
- un historique consultable.

Les données d'un projet ne doivent pas être mélangées avec celles d'un autre.

## 6. Principes techniques
- Séparer l'orchestration, les agents, les fournisseurs de modèles, les outils et l'interface.
- Utiliser des adaptateurs pour pouvoir remplacer un fournisseur sans réécrire tout le système.
- Garder les clés API et secrets côté serveur, jamais dans le dépôt public ni dans le navigateur.
- Prévoir des journaux d'exécution et des erreurs compréhensibles.
- Prévoir des tests automatisés lorsque cela est possible.
- Documenter les dépendances, versions et procédures de restauration.

La technologie finale sera choisie après comparaison des options gratuites, de leur compatibilité mobile et de leurs limites réelles.

## 7. Interface mobile
L'interface doit rester utilisable sur iPhone : navigation simple, textes lisibles, commandes tactiles, formulaires courts, affichage des missions et statuts, accès aux fichiers et rapports. Éviter les opérations qui nécessitent un ordinateur lorsque des alternatives mobiles existent.

## 8. Sécurité et gouvernance
- Appliquer le principe du moindre privilège.
- Ne jamais demander ni enregistrer le mot de passe GitHub de l'utilisateur.
- Ne jamais publier de secrets ou de données personnelles dans le dépôt.
- Effectuer une sauvegarde avant toute modification importante.
- Demander une approbation explicite avant une suppression irréversible, une dépense, une migration risquée ou un déploiement public.
- Distinguer clairement les propositions, les actions effectuées et les actions réellement vérifiées.

## 9. Budget
Le budget initial est fixé à 0 FCFA. Les services gratuits et logiciels open source sont prioritaires. Aucun abonnement, achat de crédits ou service payant ne peut être activé sans accord explicite.

## 10. Projet pilote : NOVA CITY
NOVA CITY sert à valider l'organisation multi-agents sur un projet concret. Les spécifications connues sont conservées dans `projects/nova-city/`. Les agents doivent vérifier les fichiers et l'état réel du projet avant de modifier un environnement ou de prétendre qu'une fonctionnalité existe.

## 11. Indicateurs de réussite
- Une mission peut être créée, planifiée et suivie.
- Le Manager peut déléguer à des spécialistes et réunir leurs résultats.
- Chaque livrable possède un statut et des preuves de vérification.
- Les décisions, versions et fichiers sont conservés par projet.
- Les actions sensibles sont protégées par une approbation.
- Le flux principal est utilisable depuis un iPhone.

## 12. Règle de vérité sur l'avancement
Ce document décrit la cible. Il ne prouve pas que les agents, l'interface, les connexions ou les automatisations sont déjà implémentés. Chaque capacité devra être développée, testée et documentée avant d'être annoncée comme opérationnelle.
