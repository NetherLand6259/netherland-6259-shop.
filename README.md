# Netherland 62/59 🇳🇱🇲🇦🇺🇸 — Telegram Mini App

Starter MVP : catalogue, catégories, recherche, panier, commande, choix livraison/retrait, choix du moyen de paiement et notification Telegram au vendeur.

## Important avant publication

- Les produits/prix du catalogue sont des exemples à remplacer dans `server.js`.
- Les choix « carte bancaire » et « PayPal » sont pour le moment des préférences de paiement enregistrées dans la commande. Aucun paiement n'est débité. Pour encaisser en ligne, il faut créer/configurer un compte marchand et intégrer Stripe/PayPal avec vérification serveur et webhooks.
- Le serveur vérifie `Telegram.WebApp.initData` avec le token du bot. Ne remplacez pas cette vérification par `initDataUnsafe`.
- Le retrait doit être confirmé avec une adresse/consigne de retrait réelle avant d'ouvrir la boutique au public.
- La base SQLite convient à un hébergement avec disque persistant. Sur un hébergement à système de fichiers éphémère, configurez un volume persistant ou remplacez SQLite par une base managée.

## Lancer en local

1. Installer Node.js 20 ou plus.
2. Copier `.env.example` vers `.env`.
3. Renseigner `BOT_TOKEN` et `ADMIN_CHAT_ID`.
4. Dans un terminal : `npm install` puis `npm start`.
5. Ouvrir `http://localhost:3000`. Pour tester les commandes depuis un navigateur local, mettre `ALLOW_DEMO_MODE=true` dans `.env` (ne jamais le faire en production).

## Déployer

Déployez le dépôt sur un hébergeur Node.js qui fournit HTTPS et un disque persistant (par exemple Render avec un Persistent Disk), avec :
- Build command : `npm install`
- Start command : `npm start`
- Variables : `BOT_TOKEN`, `ADMIN_CHAT_ID`, `ALLOW_DEMO_MODE=false`
- Persistent disk monté sur le dossier `data/`.

Après déploiement, vérifiez `https://VOTRE-DOMAINE/health` et ouvrez le site HTTPS.

## Configurer Telegram

1. Créez le bot via [@BotFather](https://t.me/BotFather) avec `/newbot`.
2. Gardez le token privé et placez-le dans `BOT_TOKEN`.
3. Récupérez votre identifiant Telegram numérique (par exemple avec un bot d'information d'identifiant) et placez-le dans `ADMIN_CHAT_ID`.
4. Dans BotFather, utilisez `/setmenubutton`, sélectionnez votre bot, choisissez un texte comme `Ouvrir la boutique`, puis collez l'URL HTTPS de votre mini-app.
5. Ouvrez le bot et testez le bouton. Les commandes validées sont enregistrées dans SQLite et envoyées à l'identifiant administrateur configuré.

## Personnaliser les produits

Modifiez le tableau `products` dans `server.js`. Les prix sont exprimés en centimes : `1590` = `15,90 €`. Les images de produits peuvent remplacer les émojis dans `public/app.js`/`public/styles.css` lorsque vous ajoutez votre propre catalogue photo.

## Contrôles de lancement

- [ ] Remplacer tous les produits et prix d'exemple.
- [ ] Définir les frais, zones et délais de livraison.
- [ ] Définir l'adresse et les horaires de retrait.
- [ ] Configurer un vrai prestataire de paiement avant d'annoncer le paiement par carte/PayPal.
- [ ] Publier les conditions de vente, retours, confidentialité et coordonnées du vendeur.
- [ ] Faire une commande test et vérifier la notification Telegram.
