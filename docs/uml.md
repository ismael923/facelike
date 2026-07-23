# Diagrammes Merise de FaceLike

## 1. Diagramme de cas d’utilisation

- Utilisateur : s’inscrire, se connecter, publier, commenter, aimer, envoyer une demande d’ami, envoyer un message.
- Administrateur : gérer les utilisateurs, modérer les publications, consulter les statistiques.

## 2. Diagramme de classes

- User : id, fullname, email, password, profile_picture, bio, is_admin, is_banned
- Post : id, user_id, content, image, created_at
- Comment : id, post_id, user_id, content
- Like : id, post_id, user_id
- Friend : id, user_id, friend_id, status
- Message : id, sender_id, receiver_id, content, is_read
- Notification : id, user_id, sender_id, type, reference_id, content

## 3. Diagramme de séquence

1. Un utilisateur se connecte.
2. Le front envoie une requête au contrôleur d’authentification.
3. Le contrôleur interroge le modèle utilisateur.
4. La session est créée et l’utilisateur est redirigé vers le fil d’actualité.

## 4. Diagramme d’activité

1. L’utilisateur ouvre l’application.
2. Si non connecté, il accède à la page de connexion.
3. Après authentification, il peut consulter le fil, publier, discuter ou gérer ses amis.
4. L’administrateur accède à la zone d’administration.
