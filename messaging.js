/**
 * BENOTUDE - MESSAGERIE
 * Liste des utilisateurs + envoi + réception en temps réel
 */

let currentConversationId = null;
let currentRecipientUid = null; // to track for conversation updates

// Charger la liste des conversations en cours
function loadConversations() {
    console.log("[MESSAGING] Chargement liste conversations");

    const container = document.getElementById('messages-container');
    if (!container) return;
    const currentUid = window.auth.currentUser.uid;

    container.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:1rem;">
            <h3>Conversations</h3>
            <button id="new-conv-btn" class="btn-contact" style="font-size:0.875rem; padding:0.25rem 0.5rem;">✚ Nouveau</button>
        </div>
        <div id="conversations-list"></div>
    `;
    const listEl = document.getElementById('conversations-list');
    const newBtn = document.getElementById('new-conv-btn');
    if (newBtn) newBtn.addEventListener('click', loadUsersList);

    const convQuery = window.dbFirestore.collection('conversations')
        .where('participants', 'array-contains', currentUid)
        .orderBy('lastTimestamp', 'desc');

    const unsubscribe = convQuery.onSnapshot(snapshot => {
        listEl.innerHTML = '';
        if (snapshot.empty) {
            // pas de discussion : basculer vers liste utilisateurs
            container.innerHTML = '<h3>Nouvelle conversation</h3><div id="users-list"></div>';
            loadUsersList();
            return;
        }
        snapshot.forEach(doc => {
            const conv = doc.data();
            const otherUid = conv.participants.find(uid => uid !== currentUid);
            // récupération des infos utilisateur secondaire
            window.dbFirestore.collection('users').doc(otherUid).get()
                .then(userDoc => {
                    if (!userDoc.exists) return;
                    const user = userDoc.data();
                    const initials = `${user.prenom.charAt(0)}${user.nom.charAt(0)}`.toUpperCase();
                    const preview = conv.lastMessage ? conv.lastMessage.substring(0, 30) : '';
                    const timeAgo = conv.lastTimestamp ? new Date(conv.lastTimestamp.toDate()).toLocaleTimeString() : '';
                    const online = user.online ? '<span class="chat-status"></span>' : '<span class="chat-status offline"></span>';

                    const item = document.createElement('div');
                    item.className = 'conversation-item';
                    item.innerHTML = `
                        <div class="conversation-header">
                            <div class="conversation-avatar">${initials}</div>
                            <div class="conversation-info">
                                <div class="conversation-name">${user.prenom} ${user.nom}</div>
                                <div class="conversation-preview">${preview}</div>
                            </div>
                            ${online}
                        </div>
                        <div class="conversation-time">${timeAgo}</div>
                    `;
                    item.addEventListener('click', () => {
                        openConversation(otherUid, user.prenom, user.nom);
                    });
                    listEl.appendChild(item);
                });
        });
    }, err => {
        console.error('[MESSAGING] Erreur récupération conversations:', err);
        container.innerHTML = '<p>Erreur chargement des conversations.</p>';
    });
    // on pourrait conserver unsubscribe pour appeler plus tard si besoin

}

// Charger la liste des autres utilisateurs (pour nouveau message)
function loadUsersList() {
    console.log("[MESSAGING] Début chargement liste utilisateurs");

    const container = document.getElementById('messages-container');
    if (!container) {
        console.error("[MESSAGING] Conteneur #messages-container introuvable");
        return;
    }

    // vider l'état de conversation en cours
    currentConversationId = null;

    if (!window.auth || !window.auth.currentUser) {
        container.innerHTML = '<p>Vous devez être connecté pour voir les messages</p>';
        console.warn("[MESSAGING] Utilisateur non connecté");
        return;
    }

    const currentUid = window.auth.currentUser.uid;
    console.log("[MESSAGING] Utilisateur actuel:", currentUid);

    window.dbFirestore.collection('users')
        .get()
        .then(snapshot => {
            console.log("[MESSAGING] Utilisateurs récupérés:", snapshot.size);
            container.innerHTML = `
                <button id="back-to-convs" class="chat-back-btn">← Discussions</button>
                <h3>Étudiants disponibles</h3>
                <div id="users-list"></div>
            `;

            const backBtn = document.getElementById('back-to-convs');
            if (backBtn) backBtn.addEventListener('click', loadConversations);

            const list = document.getElementById('users-list');
            const users = [];

            snapshot.forEach(doc => {
                if (doc.id !== currentUid) {
                    const data = doc.data();
                    users.push({ id: doc.id, ...data });
                }
            });

            if (users.length === 0) {
                list.innerHTML = '<p>Aucun autre étudiant trouvé</p>';
                console.log("[MESSAGING] Aucun utilisateur trouvé sauf soi-même");
                return;
            }

            console.log("[MESSAGING] Affichage de", users.length, "utilisateurs");
            users.forEach(user => {
                const initiales = `${user.prenom.charAt(0)}${user.nom.charAt(0)}`.toUpperCase();
                const onlineDot = user.online ? '<span class="chat-status"></span>' : '<span class="chat-status offline"></span>';
                const elem = document.createElement('div');
                elem.className = 'user-contact';
                elem.style.cursor = 'pointer';
                elem.style.padding = '0.75rem';
                elem.style.borderRadius = '0.75rem';
                elem.style.marginBottom = '0.5rem';
                elem.style.background = '#f8f9fa';
                elem.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 0.75rem;">
                        <div class="user-avatar" style="width: 40px; height: 40px;">${initiales}</div>
                        <div>
                            <div style="font-weight: 600;">${user.prenom} ${user.nom} ${onlineDot}</div>
                            <div style="font-size: 0.875rem; color: #6b7280;">${user.departement} • ${user.niveau}</div>
                        </div>
                    </div>
                `;

                elem.addEventListener('click', () => {
                    console.log("[MESSAGING] Ouverture conversation avec:", user.id);
                    openConversation(user.id, user.prenom, user.nom);
                });

                list.appendChild(elem);
            });
        })
        .catch(err => {
            console.error("[MESSAGING] Erreur Firestore:", err.code, err.message);
            container.innerHTML = '<p>Erreur chargement des contacts. Vérifiez les permissions Firestore.</p>';
            if (err.code === 'permission-denied') {
                container.innerHTML += '<p style="color:red;">⚠️ Vérifiez vos règles Firestore, la lecture de la collection <code>users</code> doit être autorisée pour les utilisateurs authentifiés.</p>';
            }
        });
}

// Ouvrir une conversation
function openConversation(recipientUid, prenom, nom) {
    currentRecipientUid = recipientUid; // store for updates

    console.log("[MESSAGING] Ouverture conversation");
    const currentUid = window.auth.currentUser.uid;
    const ids = [currentUid, recipientUid].sort();
    currentConversationId = `${ids[0]}_${ids[1]}`;

    const initials = prenom.charAt(0) + nom.charAt(0);
    const container = document.getElementById('messages-container');
    container.innerHTML = `
        <div class="chat-window">
            <div class="chat-header">
                <button id="back-to-contacts" class="chat-back-btn">←</button>
                <div class="chat-header-info">
                    <div class="conversation-avatar">${initials}</div>
                    <div class="conversation-name">${prenom} ${nom}</div>
                </div>
            </div>
            <div id="chat-messages" class="chat-messages"></div>
            <div class="chat-input-container">
                <input type="text" id="message-input" class="chat-input" placeholder="Votre message...">
                <button id="send-message-btn" class="chat-send-btn">Envoyer</button>
            </div>
        </div>
    `;

    const backBtn = document.getElementById('back-to-contacts');
    if (backBtn) {
        backBtn.addEventListener('click', loadUsersList);
    }

    listenMessages(currentConversationId);

    // ensure input remains visible when mobile keyboard opens
    const inputEl = document.getElementById('message-input');
    if (inputEl) {
        inputEl.addEventListener('focus', () => {
            setTimeout(() => {
                inputEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 300);
        });
        window.addEventListener('resize', () => {
            setTimeout(() => {
                inputEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 200);
        });
    }

    // mettre à jour / créer le document de conversation
    const convRef = window.dbFirestore.collection('conversations').doc(currentConversationId);
    convRef.set({
        participants: [window.auth.currentUser.uid, recipientUid],
        lastTimestamp: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    const sendBtn = document.getElementById('send-message-btn');
    if (sendBtn) {
        sendBtn.addEventListener('click', sendMessage);
    } else {
        console.error("[MESSAGING] Bouton envoyer introuvable");
    }
}

// Écouter les messages
function listenMessages(conversationId) {
    console.log("[MESSAGING] Écoute des messages pour conversation:", conversationId);
    const chat = document.getElementById('chat-messages');
    if (!chat) return;

    const currentUid = window.auth?.currentUser?.uid;
    if (!currentUid) {
        console.warn("[MESSAGING] utilisateur non connecté lors de l'écoute");
    }
    console.log("[MESSAGING] currentUid=", currentUid, "contains?", conversationId && currentUid ? conversationId.includes(currentUid) : 'n/a');

    // log du document de conversation pour vérifier sa présence et participants
    const convRef = window.dbFirestore.collection('conversations').doc(conversationId);
    convRef.get().then(doc => {
        console.log('[MESSAGING] conversation doc exists=', doc.exists, 'data=', doc.data());
    }).catch(err => {
        console.error('[MESSAGING] erreur lecture doc conversation', err);
    });

    if (!conversationId) {
        console.error("[MESSAGING] conversationId invalide");
        return;
    }

    window.dbFirestore.collection('messages')
        .doc(conversationId)
        .collection('messages')
        .orderBy('timestamp', 'asc')
        .onSnapshot(snapshot => {
            chat.innerHTML = '';
            snapshot.forEach(doc => {
                const msg = doc.data();
                const isMe = msg.from === window.auth.currentUser.uid;
                const bubble = document.createElement('div');
                bubble.style.maxWidth = '70%';
                bubble.style.padding = '0.75rem 1rem';
                bubble.style.borderRadius = '1rem';
                bubble.style.marginBottom = '0.75rem';
                bubble.style.background = isMe ? 'var(--primary)' : 'var(--gray-200)';
                bubble.style.color = isMe ? 'white' : 'black';
                bubble.style.marginLeft = isMe ? 'auto' : '0';
                bubble.style.borderBottomRightRadius = isMe ? '0' : '1rem';
                bubble.style.borderBottomLeftRadius = isMe ? '1rem' : '0';
                bubble.textContent = msg.text || '';
                chat.appendChild(bubble);
            });
            chat.scrollTop = chat.scrollHeight;
        }, err => {
            console.error("[MESSAGING] Erreur écoute:", err);
            if (err.code === 'permission-denied') {
                chat.innerHTML = '<p style="color:red;">⚠️ Impossible de lire les messages. Vérifiez vos règles Firestore.</p>';
            }
        });
}

// Envoyer un message
function sendMessage() {
    const recipientUid = currentRecipientUid;

    const input = document.getElementById('message-input');
    const sendBtn = document.getElementById('send-message-btn');
    const text = input?.value?.trim();
    if (!text || !currentConversationId) {
        console.warn("[MESSAGING] Message vide ou conversation non définie");
        return;
    }

    const currentUid = window.auth.currentUser.uid;
    sendBtn.disabled = true;

    window.dbFirestore.collection('messages')
        .doc(currentConversationId)
        .collection('messages')
        .add({
            from: currentUid,
            text,
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
        })
        .then(() => {
            input.value = '';
            console.log("[MESSAGING] Message envoyé");
            // mettre à jour la conversation avec dernier message
            const convRef = window.dbFirestore.collection('conversations').doc(currentConversationId);
            convRef.set({
                lastMessage: text,
                lastTimestamp: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
        })
        .catch(err => {
            console.error("[MESSAGING] Erreur envoi:", err);
            if (err.code === 'permission-denied') {
                alert('⚠️ Vous n\'avez pas la permission d\'envoyer ce message.');
            } else {
                alert('Erreur envoi du message');
            }
        })
        .finally(() => {
            sendBtn.disabled = false;
        });
}

// Initialisation
function initMessaging() {
    console.log("[MESSAGING] Initialisation messagerie");
    // par défaut on affiche les discussions existantes
    loadConversations();
}

// Appel quand on ouvre la page messages (via ui.js)