/**
 * BENOTUDE - INTERFACE UTILISATEUR
 * Gestion de la navigation et des interactions UI
 */

// Navigation entre les pages
function showPage(pageName) {
    console.log(`📄 Navigation vers: ${pageName}`);
    
    const pages = document.querySelectorAll('.page');
    const navItems = document.querySelectorAll('.nav-item');

    // Masquer toutes les pages
    pages.forEach(page => page.classList.remove('active'));

    // Afficher la page demandée
    const targetPage = document.getElementById(`page-${pageName}`);
    if (targetPage) {
        targetPage.classList.add('active');
    } else {
        console.error(`❌ Page non trouvée : page-${pageName}`);
        return;
    }

    // Mettre à jour la navigation active
    navItems.forEach(item => {
        item.classList.remove('active');
        if (item.dataset.page === pageName) {
            item.classList.add('active');
        }
    });

    // Scroll en haut de la page
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Chargements spécifiques selon la page
    setTimeout(() => {
        if (pageName === 'profil') {
            loadProfileContent();
        } else if (pageName === 'messages') {
            loadMessagesContent();
        } else if (pageName === 'publier') {
            if (typeof loadPublishForm === 'function') {
                loadPublishForm();
            }
        } else if (pageName === 'accueil') {
            if (typeof loadBooks === 'function') loadBooks();
            if (typeof loadStats === 'function') loadStats();
        } else if (pageName === 'recherche') {
            if (typeof performAdvancedSearch === 'function') {
                // Préparer la recherche avancée
            }
        }
    }, 50);
}

// Charger le contenu du profil
function loadProfileContent() {
    const profileContainer = document.getElementById('profile-content');
    if (!profileContainer) {
        console.error('❌ Container profil introuvable');
        return;
    }

    if (!window.auth || !window.auth.currentUser) {
        profileContainer.innerHTML = `
            <div class="profile-section">
                <div class="empty-state">
                    <div class="empty-state-icon">👤</div>
                    <p>Vous devez être connecté pour voir votre profil</p>
                </div>
            </div>
        `;
        return;
    }

    const user = window.auth.currentUser;
    console.log('📋 Chargement du profil pour:', user.email);

    // Afficher un loader pendant le chargement
    profileContainer.innerHTML = `
        <div class="profile-section">
            <div style="text-align: center; padding: 2rem;">
                <div style="font-size: 3rem; margin-bottom: 1rem;">⏳</div>
                <p>Chargement du profil...</p>
            </div>
        </div>
    `;

    window.dbFirestore.collection('users').doc(user.uid).get()
        .then(doc => {
            if (!doc.exists) {
                profileContainer.innerHTML = `
                    <div class="profile-section">
                        <div class="empty-state">
                            <div class="empty-state-icon">⚠️</div>
                            <p>Profil introuvable</p>
                        </div>
                    </div>
                `;
                return;
            }

            const data = doc.data();
            const initiales = `${data.prenom.charAt(0)}${data.nom.charAt(0)}`.toUpperCase();
            const deptNames = {
                'GI': 'Génie Informatique',
                'GC': 'Génie Civil',
                'GM': 'Génie Mécanique',
                'GE': 'Génie Électrique'
            };

            profileContainer.innerHTML = `
                <div class="profile-section">
                    <div class="profile-header">
                        <div class="profile-avatar" id="profile-avatar">${initiales}</div>
                        <div class="profile-info">
                            <h2 id="profile-name">${data.prenom} ${data.nom}</h2>
                            <div class="profile-meta" id="profile-meta">${deptNames[data.departement] || data.departement} • ${data.niveau}</div>
                            <div style="margin-top: 0.5rem; font-size: 0.875rem; color: var(--gray-600);">
                                ✉️ <span id="profile-email">${data.email}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="profile-section">
                    <h3 style="margin-bottom: 1rem;">📚 Mes livres publiés</h3>
                    <div id="my-books-list">
                        <p style="text-align:center; color:var(--gray-600);">⏳ Chargement de vos livres...</p>
                    </div>
                </div>

                <div class="profile-section">
                    <button class="btn-logout" onclick="logout()">
                        🚪 Se déconnecter
                    </button>
                </div>
            `;

            console.log('✅ Profil chargé avec succès');

            // récupérer les livres publiés par cet utilisateur
            const myBooksContainer = document.getElementById('my-books-list');
            if (myBooksContainer) {
                firebase.firestore().collection('books')
                    .where('proprietaire.uid', '==', user.uid)
                    .get()
                    .then(snapshot => {
                        if (snapshot.empty) {
                            myBooksContainer.innerHTML = `
                                <div class="empty-state">
                                    <div class="empty-state-icon">📚</div>
                                    <p>Vous n'avez pas encore publié de livres</p>
                                    <button class="btn-contact" style="margin-top: 1rem;" onclick="showPage('publier')">
                                        Publier un livre
                                    </button>
                                </div>
                            `;
                        } else {
                            const books = [];
                            snapshot.forEach(doc => books.push({ id: doc.id, ...doc.data() }));
                            myBooksContainer.innerHTML = '<div class="books-grid">' +
                                books.map(book => createBookCard(book)).join('') +
                                '</div>';
                        }
                    })
                    .catch(err => {
                        console.error('❌ Erreur récupération livres profil:', err);
                        myBooksContainer.innerHTML = '<p style="color:red;">Erreur chargement livres</p>';
                    });
            }
        })
        .catch(err => {
            console.error('❌ Erreur chargement profil:', err);
            profileContainer.innerHTML = `
                <div class="profile-section">
                    <div class="empty-state">
                        <div class="empty-state-icon">❌</div>
                        <p>Erreur lors du chargement du profil</p>
                        <button class="btn-contact" style="margin-top: 1rem;" onclick="loadProfileContent()">
                            Réessayer
                        </button>
                    </div>
                </div>
            `;
        });
}

// Charger le contenu de la messagerie
function loadMessagesContent() {
    const messagesContainer = document.getElementById('messages-container');
    if (!messagesContainer) return;

    // afficher un layout minimal pendant l'initialisation
    messagesContainer.innerHTML = `
        <div style="text-align: center; padding: 2rem;">
            <div style="font-size: 3rem; margin-bottom: 1rem;">⏳</div>
            <p>Chargement de la messagerie...</p>
        </div>
    `;

    // lancer le module de messagerie (crée ses propres vues)
    if (typeof initMessaging === 'function') {
        initMessaging();
    } else {
        console.error('⚠️ initMessaging n\'est pas défini');
    }
}

// Initialiser l'interface utilisateur
function initUI() {
    console.log('🎨 Initialisation de l\'interface utilisateur...');
    
    // Navigation bottom
    const navItems = document.querySelectorAll('.bottom-nav .nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const pageName = item.dataset.page;
            if (pageName) {
                showPage(pageName);
            }
        });
    });

    // Boutons icônes du header
    const iconBtns = document.querySelectorAll('.icon-btn[data-page]');
    iconBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const pageName = btn.dataset.page;
            if (pageName) {
                showPage(pageName);
            }
        });
    });

    console.log('✅ Interface utilisateur initialisée');
}

// Initialisation au chargement
document.addEventListener('DOMContentLoaded', () => {
    initUI();
});