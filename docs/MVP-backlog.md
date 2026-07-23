# Backlog MVP — FaceLike

Objectif : livrer un MVP réutilisable et testable en itérations courtes.

Priorité (Phase 1 - MVP, ~2-3 semaines estimés pour un dev expérimenté):

1. Auth & profils (2-3 jours)
   - Login, register, mot de passe oublié/reset
   - Upload avatar (Multer) + validate
   - Edition profil (bio, photo)

2. Posts & médias (3-5 jours)
   - CRUD posts (texte + image)
   - Affichage fil (pagination)
   - Upload sécurisé et stockage local

3. Commentaires & réactions (2-3 jours)
   - Commentaires CRUD
   - Réactions multiples (like, love, haha, wow, sad, angry)
   - Affichage sommaire des réactions

4. Amis & groupes simples (2-3 jours)
   - Demande d'ami, accept/reject
   - Liste d'amis (API + UI)
   - Groupes d'amis (création, membres)

5. Notifications & présence (2-3 jours)
   - Notifications persistantes (DB)
   - Socket.IO : push notifications + user_status events

6. Messagerie 1:1 (3-4 jours)
   - Envoi/réception simple via Socket.IO
   - Historique messages en DB

7. Tests, sécurité & déploiement (2-4 jours)
   - Sanitize inputs, param binding
   - Rate limiting endpoints critiques
   - Préparation Docker + configuration env

Phase 2 (avancé) : live streaming scalable (WebRTC + TURN), pages, marketplace, recherche avancée, modération, analytics.

Notes d'estimation : dépend fortement du niveau de tests/qualité et des règles de modération. Les durées ci-dessus sont des ordres de grandeur pour un développeur full-stack expérimenté travaillant seul.
