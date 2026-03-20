/**
 * BENOTUDE - SERVICE WORKER
 * Gestion du cache et mode hors ligne
 * Version corrigée - gestion d'erreurs addAll + chemins vérifiés
 */

const CACHE_NAME = 'benotude-static-v1.0.4'; // version bump forcing SW update
const RUNTIME_CACHE = 'benotude-runtime-v1.0.4';

// Fichiers statiques essentiels (vérifie que ces chemins existent vraiment !)
const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/manifest.json',
    '/css/style.css',
    '/css/auth.css',
    '/css/app.css',
    '/css/messaging.css',
    '/js/firebase.js',
    '/js/database.js',
    '/js/auth.js',
    '/js/books.js',
    '/js/ui.js',
    '/js/app.js',
    '/messaging.js',
    '/icons/icon-192.png',
    '/icons/icon-512.png'
];

// Installation du Service Worker
self.addEventListener('install', (event) => {
    console.log('🔧 Service Worker: Installation en cours...');

    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(async (cache) => {
                console.log('📦 Mise en cache des fichiers statiques');
                // Ajoute un par un pour voir quel fichier échoue
                for (const url of STATIC_ASSETS) {
                    try {
                        await cache.add(url);
                        console.log(`Cache OK: ${url}`);
                    } catch (err) {
                        console.warn(`Échec cache pour ${url}:`, err);
                    }
                }
                console.log('✅ Cache statique terminé');
                return self.skipWaiting();
            })
            .catch((error) => {
                console.error('❌ Erreur installation SW', error);
            })
    );
});

// Activation : suppression anciens caches
self.addEventListener('activate', (event) => {
    console.log('🚀 Service Worker: Activation...');

    event.waitUntil(
        caches.keys()
            .then((cacheNames) => {
                return Promise.all(
                    cacheNames
                        .filter((name) => name !== CACHE_NAME && name !== RUNTIME_CACHE)
                        .map((name) => caches.delete(name))
                );
            })
            .then(() => self.clients.claim())
    );
});

// Interception des requêtes (inchangé mais propre)
self.addEventListener('fetch', (event) => {
    const request = event.request;
    const url = new URL(request.url);

    if (!url.protocol.startsWith('http') || request.method !== 'GET') {
        return;
    }

    if (STATIC_ASSETS.some(asset => url.pathname.endsWith(asset) || url.pathname === asset)) {
        event.respondWith(cacheFirst(request));
        return;
    }

    event.respondWith(networkFirst(request));
});

async function cacheFirst(request) {
    const cached = await caches.match(request);
    if (cached) return cached;

    try {
        const response = await fetch(request);
        if (response && response.status === 200) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, response.clone());
        }
        return response;
    } catch (err) {
        return new Response('Erreur réseau', { status: 503 });
    }
}

async function networkFirst(request) {
    try {
        const response = await fetch(request);
        if (response && response.status === 200) {
            const cache = await caches.open(RUNTIME_CACHE);
            cache.put(request, response.clone());
        }
        return response;
    } catch (err) {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.destination === 'document') return caches.match('/');
        return new Response('Hors ligne', { status: 503 });
    }
}

console.log('🎉 Service Worker Benotude chargé');