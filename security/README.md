# Sécurité et règles d'approbation

## Dépôt public
Ne jamais y déposer :
- clés API, secrets, mots de passe ou jetons d'accès ;
- fichiers `.env` contenant des valeurs réelles ;
- données personnelles ou exports privés ;
- sauvegardes contenant des identifiants.

Utiliser des exemples tels que `.env.example` avec des valeurs fictives et clairement signalées.

## Accès
- Appliquer le moindre privilège.
- N'accorder que les permissions nécessaires au dépôt concerné.
- Ne jamais demander à l'utilisateur de communiquer son mot de passe ou un jeton secret dans la conversation.

## Approbation obligatoire
Demander l'accord explicite avant :
- toute dépense ou activation d'un service payant ;
- toute suppression irréversible ;
- toute migration risquée ou modification destructive ;
- tout déploiement public ou changement affectant des utilisateurs ;
- toute action modifiant un autre projet, notamment StoryForge Studio.

## Sauvegarde et traçabilité
- Sauvegarder avant les changements importants.
- Décrire les fichiers touchés et le but de chaque modification.
- Consigner les tests effectués et leurs résultats.
- Distinguer les actions réalisées des actions simplement proposées.
- Ne jamais annoncer une réussite sans résultat vérifiable.