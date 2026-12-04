# Tinchebray Cyclo 4.0 – Administration

Application indépendante de gestion du club, conçue pour PC et iPhone.

## État actuel

Cette première livraison est un prototype d'interface. Elle ne contient aucune donnée réelle et aucune connexion externe active. Ne pas ouvrir l'accès public ni importer de données personnelles avant la mise en place de l'authentification et des règles de sécurité.

## Technologies prévues

- React, TypeScript et Vite
- Supabase / PostgreSQL en région européenne
- API Google (Gmail, Contacts et Drive) via OAuth côté serveur
- API HelloAsso via fonctions serveur
- Netlify pour l'hébergement
- PWA pour l'installation sur iPhone

## Développement local

1. Installer Node.js 22.
2. Dans ce dossier, lancer npm install.
3. Lancer npm run dev.

## Sécurité

Les variables privées et secrets OAuth ne doivent jamais être préfixés par VITE_ ni stockés dans Git. Les données réelles ne seront importées qu'après configuration de Supabase Auth, de la liste des administrateurs autorisés et des politiques RLS.

## Déploiement

Le site public continue à utiliser la branche main. Cette application est développée sur la branche tinchebray-admin et doit être déployée comme un site Netlify distinct, avec le sous-domaine admin.tinchebray-cyclo.com. Le DNS et le domaine ne sont pas encore configurés.
