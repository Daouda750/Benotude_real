/**
 * BENOTUDE - FIREBASE MESSAGING SERVICE WORKER
 * Gestion des notifications push Firebase
 */

// Importer les scripts Firebase
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-compat.js');

// Configuration Firebase (à remplacer par votre configuration)
const firebaseConfig = {
    apiKey: "VOTRE_API_KEY",
    authDomain: "votre-projet.firebaseapp.com",
    projectId: "votre-projet-id",
    storageBucket: "votre-projet.appspot.com",
    messagingSenderId: "123456789012",
    appId: "1:123456789012:web:xxxxxxxxxxxxx"
};

// Initialiser Firebase
let messaging;
try {
    firebase.initializeApp(firebaseConfig);
    messaging = firebase.messaging();
    console.log('✅ Firebase Messaging initialisé');
} catch (error) {
    console.error('❌ Erreur initialisation Firebase Messaging:', error);
}

// Gestion des messages en arrière-plan
if (messaging) {
    messaging.onBackgroundMessage((payload) => {
        console.log('📬 Message reçu en arrière-plan:', payload);

        const notificationTitle = payload.notification?.title || 'Benotude';
        const notificationOptions = {
            body: payload.notification?.body || 'Nouveau message',
            icon: payload.notification?.icon || '/icons/icon-192.png',
            badge: '/icons/icon-192.png',
            vibrate: [200, 100, 200],
            data: payload.data,
            actions: [
                {
                    action: 'open',
                    title: 'Ouvrir',
                    icon: '/icons/icon-192.png'
                },
                {
                    action: 'dismiss',
                    title: 'Ignorer'
                }
            ],
            tag: payload.data?.messageId || 'notification',
            requireInteraction: false,
            silent: false
        };

        return self.registration.showNotification(
            notificationTitle,
            notificationOptions
        );
    });
}

// Gestion des clics sur les notifications
self.addEventListener('notificationclick', (event) => {
    console.log('👆 Clic sur notification Firebase:', event.action);

    event.notification.close();

    if (event.action === 'open' || !event.action) {
        const urlToOpen = event.notification.data?.url || '/';
        
        event.waitUntil(
            clients.matchAll({ type: 'window', includeUncontrolled: true })
                .then((windowClients) => {
                    // Vérifier si une fenêtre est déjà ouverte
                    for (let client of windowClients) {
                        if (client.url === urlToOpen && 'focus' in client) {
                            return client.focus();
                        }
                    }
                    
                    // Ouvrir une nouvelle fenêtre
                    if (clients.openWindow) {
                        return clients.openWindow(urlToOpen);
                    }
                })
        );
    }
});

// Gestion de la fermeture des notifications
self.addEventListener('notificationclose', (event) => {
    console.log('❌ Notification fermée:', event.notification.tag);
    
    // Analytics ou suivi ici si nécessaire
});

console.log('🔥 Firebase Messaging Service Worker chargé');
