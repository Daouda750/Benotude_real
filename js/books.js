/**
 * BENOTUDE - GESTION DES LIVRES
 * Compatible avec Firebase Authentication
 */

let currentFilter = 'all';

// Helper : récupérer la liste des livres depuis Firestore
function fetchBooksFromFirestore() {
    return firebase.firestore().collection('books').get()
        .then(snapshot => {
            const list = [];
            snapshot.forEach(doc => {
                list.push({ id: doc.id, ...doc.data() });
            });
            return list;
        });
}

// Charger et afficher les livres
function loadBooks(filterCriteria = {}) {
    console.log('📚 Chargement des livres...');
    const container = document.getElementById('books-container');
    if (!container) return;

    // Afficher un loader
    container.innerHTML = '<p style="text-align:center; padding:2rem;">⏳ Chargement des livres...</p>';

    // Toujours essayer Firestore en premier
    if (firebase && firebase.firestore) {
        fetchBooksFromFirestore()
            .then(allBooks => {
                let books = allBooks;

                // appliquer les critères de filtrage
                if (filterCriteria.departement) {
                    books = books.filter(b => b.departement === filterCriteria.departement);
                }
                if (filterCriteria.niveau) {
                    books = books.filter(b => b.niveau === filterCriteria.niveau);
                }
                if (filterCriteria.statut) {
                    books = books.filter(b => b.statut === filterCriteria.statut);
                }
                if (filterCriteria.search) {
                    const q = filterCriteria.search.toLowerCase();
                    books = books.filter(b =>
                        b.titre.toLowerCase().includes(q) ||
                        b.auteur.toLowerCase().includes(q)
                    );
                }

                if (books.length === 0) {
                    container.innerHTML = `
                        <div class="empty-state">
                            <div class="empty-state-icon">📚</div>
                            <p>Aucun livre trouvé avec ces critères</p>
                        </div>
                    `;
                } else {
                    container.innerHTML = books.map(book => createBookCard(book)).join('');
                    console.log(`✅ ${books.length} livre(s) affiché(s)`);
                }
            })
            .catch(err => {
                console.error('❌ Erreur Firestore:', err);
                // fallback to local storage
                const books = db.filterBooks(filterCriteria);
                if (books.length === 0) {
                    container.innerHTML = `
                        <div class="empty-state">
                            <div class="empty-state-icon">📚</div>
                            <p>Aucun livre trouvé avec ces critères</p>
                        </div>
                    `;
                } else {
                    container.innerHTML = books.map(book => createBookCard(book)).join('');
                    console.log(`✅ ${books.length} livre(s) affiché(s) (local)`);
                }
            });
    } else {
        // pas de firestore disponible
        const books = db.filterBooks(filterCriteria);
        if (books.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📚</div>
                    <p>Aucun livre trouvé avec ces critères</p>
                </div>
            `;
        } else {
            container.innerHTML = books.map(book => createBookCard(book)).join('');
            console.log(`✅ ${books.length} livre(s) affiché(s)`);
        }
    }
}

// Créer une carte de livre
function createBookCard(book) {
    const statusClass = book.statut === 'disponible' ? 'status-disponible' : 'status-emprunte';
    const statusText = book.statut === 'disponible' ? '✅ Disponible' : '⏳ Emprunté';
    
    const deptNames = {
        'GI': 'Génie Informatique',
        'GC': 'Génie Civil',
        'GM': 'Génie Mécanique',
        'GE': 'Génie Électrique'
    };

    // choisir l'URL de couverture, utiliser défaut si vide
    const imgUrl = book.coverUrl && book.coverUrl.trim() !== ''
        ? book.coverUrl
        : 'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=400&h=600&fit=crop';

    return `
        <div class="book-card" data-dept="${book.departement}" data-status="${book.statut}">
            <img 
                src="${imgUrl}" 
                alt="${book.titre}" 
                class="book-cover"
                loading="lazy"
                onerror="if(!this.dataset.fallback){this.dataset.fallback=true;this.src='https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=400&h=600&fit=crop';}"
            >
            <div class="book-content">
                <div class="book-header">
                    <div>
                        <div class="book-status ${statusClass}">${statusText}</div>
                        <h3 class="book-title">${book.titre}</h3>
                        <div class="book-author">par ${book.auteur}</div>
                        <div class="book-meta">
                            <span class="meta-item">📚 ${deptNames[book.departement]}</span>
                            <span class="meta-item">🎓 ${book.niveau}</span>
                        </div>
                    </div>
                </div>
                <p class="book-desc">${book.description}</p>
                <div class="book-footer">
                    <div class="user-info">
                        <div class="user-avatar">${book.proprietaire.initiales}</div>
                        <div class="user-name">${book.proprietaire.prenom} ${book.proprietaire.nom.charAt(0)}.</div>
                    </div>
                    <button class="btn-contact" onclick="contactUser('${book.proprietaire.prenom}', '${book.id}')">
                        ${book.statut === 'disponible' ? '💬 Contacter' : '📅 Réserver'}
                    </button>
                </div>
            </div>
        </div>
    `;
}

// Charger les filtres
function loadFilters() {
    const filtersContainer = document.getElementById('filters');
    if (!filtersContainer) return;
    
    filtersContainer.innerHTML = `
        <button class="filter-btn active" onclick="filterBooks('all', this)">
            Tous les livres
        </button>
        <button class="filter-btn" onclick="filterBooks('GI', this)">
            💻 Génie Informatique
        </button>
        <button class="filter-btn" onclick="filterBooks('GC', this)">
            🏗️ Génie Civil
        </button>
        <button class="filter-btn" onclick="filterBooks('GM', this)">
            ⚙️ Génie Mécanique
        </button>
        <button class="filter-btn" onclick="filterBooks('GE', this)">
            ⚡ Génie Électrique
        </button>
        <button class="filter-btn" onclick="filterBooks('disponible', this)">
            ✅ Disponibles
        </button>
    `;
}

// Filtrer les livres
function filterBooks(filter, btn) {
    currentFilter = filter;
    
    // Mettre à jour les boutons actifs
    document.querySelectorAll('.filter-btn').forEach(b => {
        b.classList.remove('active');
    });
    if (btn && btn.classList) {
        btn.classList.add('active');
    }
    
    // Appliquer le filtre
    let criteria = {};
    if (filter === 'disponible') {
        criteria.statut = 'disponible';
    } else if (filter !== 'all') {
        criteria.departement = filter;
    }
    
    loadBooks(criteria);
}

// Recherche globale
function handleGlobalSearch(query) {
    const trimmedQuery = query.trim();
    
    if (trimmedQuery.length < 2) {
        loadBooks();
        return;
    }
    
    loadBooks({ search: trimmedQuery });
}

// Recherche avancée
function performAdvancedSearch() {
    const criteria = {
        search: document.getElementById('search-title')?.value.trim() || '',
        departement: document.getElementById('search-dept')?.value || '',
        niveau: document.getElementById('search-niveau')?.value || '',
        statut: document.getElementById('search-status')?.value || ''
    };
    
    // Filtrer les critères vides
    Object.keys(criteria).forEach(key => {
        if (!criteria[key]) delete criteria[key];
    });
    
    const resultsContainer = document.getElementById('search-results');
    if (!resultsContainer) return;

    // utiliser Firestore si disponible
    fetchBooksFromFirestore()
        .then(allBooks => {
            let books = allBooks;
            // appliquer les mêmes filtres que loadBooks
            if (criteria.departement) {
                books = books.filter(b => b.departement === criteria.departement);
            }
            if (criteria.niveau) {
                books = books.filter(b => b.niveau === criteria.niveau);
            }
            if (criteria.statut) {
                books = books.filter(b => b.statut === criteria.statut);
            }
            if (criteria.search) {
                const q = criteria.search.toLowerCase();
                books = books.filter(b =>
                    b.titre.toLowerCase().includes(q) ||
                    b.auteur.toLowerCase().includes(q)
                );
            }

            if (books.length === 0) {
                resultsContainer.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">🔍</div>
                        <p>Aucun livre ne correspond à votre recherche</p>
                    </div>
                `;
            } else {
                resultsContainer.innerHTML = '<div class="books-grid">' + 
                    books.map(book => createBookCard(book)).join('') + 
                    '</div>';
            }
        })
        .catch(err => {
            console.error('❌ Erreur Firestore recherche avancée:', err);
            // fallback local
            const books = db.filterBooks(criteria);
            if (books.length === 0) {
                resultsContainer.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">🔍</div>
                        <p>Aucun livre ne correspond à votre recherche</p>
                    </div>
                `;
            } else {
                resultsContainer.innerHTML = '<div class="books-grid">' + 
                    books.map(book => createBookCard(book)).join('') + 
                    '</div>';
            }
        });
}

// Publier un livre - CORRIGÉ POUR FIREBASE
function handlePublish(event) {
    event.preventDefault();
    console.log('📤 Tentative de publication...');
    
    // Vérifier l'utilisateur Firebase
    const user = firebase.auth().currentUser;

    if (!user) {
        alert('⚠️ Vous devez être connecté pour publier un livre');
        console.error('❌ Aucun utilisateur connecté');
        return;
    }

    console.log('👤 Utilisateur:', user.email);
    
    // Récupérer les données du formulaire
    const titre = document.getElementById('publish-title')?.value.trim();
    const auteur = document.getElementById('publish-author')?.value.trim();
    const departement = document.getElementById('publish-dept')?.value;
    const niveau = document.getElementById('publish-niveau')?.value;
    const description = document.getElementById('publish-description')?.value.trim();
    const statut = document.getElementById('publish-status')?.value;
    const coverUrl = document.getElementById('publish-cover')?.value.trim() || 
        'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=400&h=600&fit=crop';
    
    // Validation
    if (!titre || !auteur || !departement || !niveau || !description || !statut) {
        alert('⚠️ Tous les champs obligatoires doivent être remplis');
        return;
    }

    // Récupérer profil utilisateur depuis Firestore
    let userData; // Déclarer userData en dehors pour l'utiliser dans les chaînes .then()
    
    firebase.firestore().collection('users').doc(user.uid).get()
        .then(doc => {
            if (!doc.exists) {
                throw new Error('Profil utilisateur introuvable');
            }

            userData = doc.data();
            console.log('✅ Profil récupéré:', userData);

            const bookData = {
                titre,
                auteur,
                departement,
                niveau,
                description,
                statut,
                coverUrl,
                proprietaire: {
                    uid: user.uid,
                    nom: userData.nom,
                    prenom: userData.prenom,
                    email: userData.email,
                    initiales: `${userData.prenom.charAt(0)}${userData.nom.charAt(0)}`.toUpperCase()
                },
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            };

            return firebase.firestore().collection('books').add(bookData);
        })
        .then(docRef => {
            console.log('✅ Livre ajouté:', docRef.id);

            // Ajout local (cache) avec les vraies infos utilisateur
            db.addBook({
                titre,
                auteur,
                departement,
                niveau,
                description,
                statut,
                coverUrl,
                proprietaire: {
                    uid: user.uid,
                    nom: userData.nom,
                    prenom: userData.prenom,
                    email: userData.email,
                    initiales: `${userData.prenom.charAt(0)}${userData.nom.charAt(0)}`.toUpperCase()
                }
            });

            alert('✅ Livre publié avec succès !');

            event.target.reset();
            loadBooks();
            loadStats();
            showPage('accueil');
        })
        .catch(error => {
            console.error('❌ Erreur:', error);
            alert('❌ ' + error.message);
        });
}
// Contacter un utilisateur - ouvre la messagerie
function contactUser(name, bookId) {
    // Récupérer le livre localement
    let book = db.getBooks().find(b => b.id === bookId);

    const openChat = (book) => {
        if (!book || !book.proprietaire) {
            alert('⚠️ Impossible de trouver le propriétaire du livre');
            return;
        }
        if (!window.auth || !window.auth.currentUser) {
            alert('⚠️ Vous devez être connecté pour envoyer un message');
            return;
        }
        if (book.proprietaire.uid === window.auth.currentUser.uid) {
            alert('⚠️ C\'est votre propre livre !');
            return;
        }
        showPage('messages');
        setTimeout(() => {
            openConversation(
                book.proprietaire.uid,
                book.proprietaire.prenom,
                book.proprietaire.nom
            );
            console.log('💬 Conversation ouverte avec:', book.proprietaire.prenom, book.proprietaire.nom);
        }, 300);
    };

    if (book) {
        openChat(book);
    } else {
        // essayer Firestore si le livre n'est pas en cache
        firebase.firestore().collection('books').doc(bookId).get()
            .then(doc => {
                if (doc.exists) {
                    openChat({ id: doc.id, ...doc.data() });
                } else {
                    alert('⚠️ Livre introuvable');
                }
            })
            .catch(err => {
                console.error('Erreur récupération livre pour contact:', err);
                alert('❌ Erreur lors de la récupération du livre');
            });
    }
}

// Charger les statistiques
function loadStats() {
    const stats = db.getStats();
    const statsContainer = document.getElementById('stats-overview');
    
    if (!statsContainer) return;
    
    statsContainer.innerHTML = `
        <div class="stat-card-home">
            <div class="stat-icon">📚</div>
            <div class="stat-value">${stats.totalBooks}</div>
            <div class="stat-label">Livres disponibles</div>
        </div>
        <div class="stat-card-home">
            <div class="stat-icon">👥</div>
            <div class="stat-value">${stats.totalUsers > 0 ? stats.totalUsers : '1,234'}</div>
            <div class="stat-label">Étudiants actifs</div>
        </div>
        <div class="stat-card-home">
            <div class="stat-icon">🔄</div>
            <div class="stat-value">${stats.totalExchanges}</div>
            <div class="stat-label">Échanges réalisés</div>
        </div>
        <div class="stat-card-home">
            <div class="stat-icon">⭐</div>
            <div class="stat-value">4.8</div>
            <div class="stat-label">Note moyenne</div>
        </div>
    `;
}

// Charger le formulaire de publication
function loadPublishForm() {
    console.log('📝 Chargement du formulaire de publication...');
    const formContainer = document.querySelector('.publish-form');
    if (!formContainer) {
        console.error('❌ Container formulaire introuvable');
        return;
    }
    
    formContainer.innerHTML = `
        <div class="form-group">
            <label for="publish-title">Titre du livre *</label>
            <input type="text" id="publish-title" placeholder="Ex: Algorithmique et Structures de Données" required>
        </div>

        <div class="form-group">
            <label for="publish-author">Auteur *</label>
            <input type="text" id="publish-author" placeholder="Ex: Thomas Cormen" required>
        </div>

        <div class="form-group">
            <label for="publish-cover">URL de l'image de couverture (laisser vide pour défaut)</label>
            <input type="url" id="publish-cover" placeholder="https://exemple.com/mon-image.jpg">
            <small style="color: var(--gray-500); font-size: 0.8125rem; margin-top: 0.25rem; display: block;">
                Laissez vide pour une image par défaut
            </small>
        </div>

        <div class="form-row">
            <div class="form-group">
                <label for="publish-dept">Département *</label>
                <select id="publish-dept" required>
                    <option value="">Sélectionnez...</option>
                    <option value="GI">Génie Informatique</option>
                    <option value="GC">Génie Civil</option>
                    <option value="GM">Génie Mécanique</option>
                    <option value="GE">Génie Électrique</option>
                </select>
            </div>

            <div class="form-group">
                <label for="publish-niveau">Niveau recommandé *</label>
                <select id="publish-niveau" required>
                    <option value="">Sélectionnez...</option>
                    <option value="L1">Licence 1</option>
                    <option value="L2">Licence 2</option>
                    <option value="L3">Licence 3</option>
                    <option value="M1">Master 1</option>
                    <option value="M2">Master 2</option>
                    <option value="Tous">Tous niveaux</option>
                </select>
            </div>
        </div>

        <div class="form-group">
            <label for="publish-description">Description *</label>
            <textarea id="publish-description" placeholder="Décrivez l'état du livre, les annotations, pour quels cours il est utile, etc." required rows="4"></textarea>
        </div>

        <div class="form-group">
            <label for="publish-status">Statut actuel *</label>
            <select id="publish-status" required>
                <option value="disponible">✅ Disponible maintenant</option>
                <option value="emprunte">⏳ Actuellement emprunté</option>
            </select>
        </div>

        <button type="submit" class="btn-submit btn-publish-submit">
            <span>📤 Publier le livre</span>
            <span class="btn-icon">→</span>
        </button>
    `;
    
    // IMPORTANT : Attacher l'écouteur immédiatement
    setTimeout(() => {
        const form = document.getElementById('publish-form');
        if (form) {
            // Retirer l'ancien écouteur s'il existe
            const oldForm = form.cloneNode(true);
            form.parentNode.replaceChild(oldForm, form);
            
            // Attacher le nouvel écouteur
            oldForm.addEventListener('submit', handlePublish);
            console.log('✅ Formulaire de publication prêt avec écouteur');
        } else {
            console.error('❌ Formulaire #publish-form introuvable');
        }
    }, 100);
}

// Initialiser la gestion des livres
document.addEventListener('DOMContentLoaded', () => {
    console.log('📚 Initialisation de la gestion des livres...');
    
    // Charger les filtres
    loadFilters();
    
    // Charger le formulaire de publication
    loadPublishForm();
    
    // Écouter le bouton de recherche avancée
    const searchBtn = document.getElementById('search-btn');
    if (searchBtn) {
        searchBtn.addEventListener('click', performAdvancedSearch);
    }
    
    // Écouter le champ de recherche globale
    const globalSearch = document.getElementById('global-search');
    if (globalSearch) {
        globalSearch.addEventListener('input', (e) => handleGlobalSearch(e.target.value));
    }
    
    // Écouter le bouton de rafraîchissement
    const refreshBtn = document.getElementById('refresh-books');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            loadBooks();
            loadStats();
        });
    }
    
    console.log('✅ Gestion des livres initialisée');
});