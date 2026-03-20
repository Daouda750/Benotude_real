/**
 * BENOTUDE - APPLICATION PRINCIPALE
 * Initialisation globale
 */

function initApp() {
    console.log('📦 Initialisation de l\'application Benotude...');
    
    // Vérifier localStorage
    try {
        localStorage.setItem('test', 'test');
        localStorage.removeItem('test');
        console.log('✅ LocalStorage disponible');
    } catch (e) {
        console.error('❌ LocalStorage non disponible');
        alert('⚠️ Le stockage local n\'est pas disponible. L\'application pourrait ne pas fonctionner correctement.');
    }
    
    // Statistiques des livres
    if (typeof db !== 'undefined') {
        const stats = db.getStats();
        console.log('📊 Statistiques:', stats);
    }
    
    // Vérifier Firebase
    if (window.auth && window.auth.currentUser) {
        console.log('👤 Utilisateur connecté:', window.auth.currentUser.email);
    } else {
        console.log('🔓 Aucun utilisateur connecté');
    }
    
    console.log('✅ Application initialisée avec succès');
}

// Initialisation au chargement
document.addEventListener('DOMContentLoaded', () => {
    console.log('🎬 Démarrage de Benotude...');
    initApp();
});

// Gestion des erreurs globales
window.addEventListener('error', (event) => {
    console.error('❌ Erreur globale:', event.error);
});

// Détection online/offline
window.addEventListener('online', () => {
    console.log('✅ Connexion rétablie');
});

window.addEventListener('offline', () => {
    console.warn('📡 Connexion perdue - Mode hors ligne');
});

console.log('🎓 Benotude chargé - Version 1.0.1');