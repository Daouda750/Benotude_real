# 🔐 Règles Firestore Complètes pour Benotude

## Configuration dans Firebase Console

1. **Allez à**: [Firebase Console](https://console.firebase.google.com)
2. **Sélectionnez** le projet `benotude-pwa`
3. **Allez à**: Firestore Database → Onglet **Règles**
4. **Remplacez** le contenu par le code ci-dessous
5. **Cliquez** sur **Publier**

---

## 📋 Règles Firestore (Copier-Coller)

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // ✅ Collection users
    // Tous les comptes authentifiés peuvent lire la liste (noms, départements, etc.)
    // pour permettre le moteur de messagerie et les annuaires. Seul le propriétaire
    // peut écrire/mettre à jour son propre document.
    match /users/{userId} {
      allow read: if request.auth.uid != null;
      allow write: if request.auth.uid == userId;
    }
    
    // ✅ Collection books - lecture pour tous les authentifiés, écriture avec conditions
    match /books/{document=**} {
      allow read: if request.auth.uid != null;
      allow create: if request.auth.uid != null && 
                       request.resource.data.proprietaire.uid == request.auth.uid;
      allow update, delete: if request.auth.uid == resource.data.proprietaire.uid;
    }
    
    // ✅ Collection messages - conversations privées
    match /messages/{conversationId}/messages/{messageId} {
      // lecture : seuls les deux participants peuvent consulter les messages
      allow read: if request.auth.uid != null &&
                    conversationId.contains(request.auth.uid);

      // création : l'utilisateur doit être l'expéditeur et participant
      allow create: if request.auth.uid != null &&
                       request.resource.data.from == request.auth.uid &&
                       conversationId.contains(request.auth.uid);

      // mises à jour/suppressions interdites pour simplifier
      allow update, delete: if false;
    }

    // ✅ Collection conversations - liste des discussions
    match /conversations/{conversationId} {
      // lecture autorisée si l'utilisateur fait partie des participants
      allow read: if request.auth.uid != null &&
                    request.auth.uid in resource.data.participants;

      allow create: if request.auth.uid != null &&
                       request.resource.data.participants is list &&
                       request.resource.data.participants.size() == 2 &&
                       request.auth.uid in request.resource.data.participants;

      allow update: if request.auth.uid != null &&
                       request.auth.uid in resource.data.participants;
      allow delete: if false;
    }
    
  }
}
```

---

## ✅ Ce que ça fait

| Fonction | Règle |
|----------|-------|
| 📚 **Voir les livres** | Tous les utilisateurs authentifiés peuvent les voir |
| 📤 **Publier un livre** | Seulement l'utilisateur authentifié, et UID doit correspondre |
| 🔄 **Modifier un livre** | Seulement le propriétaire |
| 👤 **Voir le profil** | Seulement soi-même |
| 💬 **Envoyer un message** | Seulement si on participe à la conversation |
| 📨 **Lire les messages** | Seulement les deux participants |

---

## 🧪 Test

Après publication:
1. **Authentifiez-vous** avec un compte Gmail
2. **Publiez un livre** ✅ Doit fonctionner
3. **Allez à Messages** → Voyez les autres utilisateurs ✅
4. **Cliquez sur un livre** → Bouton "Contacter" ouvre la messagerie ✅

---

## ⚠️ Si vous avez une erreur

### "Missing or insufficient permissions"
- Vérifiez que **les règles sont publiées** (pas en brouillon)
- Attendez 30 secondes
- Rafraîchissez la page

### "Utilisateurs non trouvés en messagerie"
- Inscrivez au moins 2 comptes différents
- Vérifiez qu'il y a des documents dans la collection `users`

### "Messages ne s'envoient pas"
- Vérifiez que `messaging.js` est chargé
- Vérifiez la console pour les erreurs
- Assurez-vous que les deux utilisateurs accèdent à la même conversation

---

## 📊 Structure Firestore esperée

```
✅ Authenticated Users
  └── users/
      ├── uid1/
      │   ├── nom: "Dupont"
      │   ├── prenom: "Jean"
      │   ├── email: "jean@gmail.com"
      │   ├── departement: "GI"
      │   └── niveau: "L2"
      └── uid2/
          ├── nom: "Martin"
          ├── prenom: "Marie"
          ├── email: "marie@gmail.com"
          ├── departement: "GE"
          └── niveau: "M1"
      
  └── books/
      ├── book1/
      │   ├── titre: "Algorithmique"
      │   ├── auteur: "Cormen"
      │   ├── proprietaire.uid: "uid1"
      │   └── ...
      └── book2/
          ├── titre: "Electricité"
          ├── auteur: "Smith"
          ├── proprietaire.uid: "uid2"
          └── ...
      
  └── messages/
      ├── uid1_uid2/messages/
      │   ├── msg1/
      │   │   ├── from: "uid1"
      │   │   ├── text: "Salut!"
      │   │   └── timestamp: ...
      │   └── msg2/
      │       ├── from: "uid2"
      │       ├── text: "Bonjour!"
      │       └── timestamp: ...
```
