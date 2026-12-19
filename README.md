# MediTech Dispatch Maroc

Application de planification et de suivi des interventions des techniciens biomédicaux dans les hôpitaux marocains.

**Site :** https://meditech-maroc.vercel.app
**Démo :** sur la page de connexion, boutons « Démo administrateur » et « Démo technicien » (données fictives, remises à zéro régulièrement). Le serveur gratuit peut mettre une minute à démarrer.

## Fonctionnalités

**Administrateur**
- Planning hebdomadaire par technicien, en brouillon ou publié, avec la liste des principaux hôpitaux du Maroc
- Import et export du planning au format CSV (Excel)
- Suivi des interventions : statut, motif d'échec, relevés kilométriques, PV d'intervention
- Notes de frais de tous les techniciens avec justificatifs
- Gestion des comptes techniciens

**Technicien**
- Planning de la semaine et des semaines suivantes, itinéraire GPS et appel du contact de l'hôpital
- Rapport d'intervention : statut, motif, kilométrage, photo ou PDF du PV
- Notes de frais avec photo du ticket

L'application s'installe sur téléphone (application web installable et APK Android).

## Technique

| Partie | Outils |
|---|---|
| Site | React 18, Vite, Tailwind CSS, Capacitor (APK Android) |
| Serveur | Node.js, Express, JWT, bcrypt, Multer |
| Base de données | PostgreSQL (Neon) |
| Hébergement | Vercel (site), Render (serveur), GitHub Actions (APK et réveil du serveur) |

- Les fichiers envoyés (PV, tickets) sont stockés en base, car le disque de l'hébergeur gratuit est effacé à chaque redémarrage.
- Le site patiente pendant le réveil du serveur et affiche un message au lieu d'une erreur.
- Les comptes de démonstration sont isolés : ils ne voient ni ne modifient les vraies données.

## Lancer le projet en local

```bash
# Serveur
cd backend
cp .env.example .env   # renseigner DATABASE_URL, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm install
npm start              # http://localhost:5000

# Site
cd frontend
npm install
npm run dev            # http://localhost:5173
```

Au premier démarrage, le serveur crée les tables et le compte administrateur défini dans `.env`.

## Auteur

Elmehdi Barjij — [portfolio](https://portfolio-rho-orpin-16.vercel.app) · [GitHub](https://github.com/mehdibarjij00-cmd)
