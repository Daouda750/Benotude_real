/**
 * BENOTUDE - AUTHENTIFICATION FIREBASE COMPAT
 * Utilise window.auth et window.dbFirestore
 */

function initAuthTabs() {
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.form-section').forEach(s => s.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById(`${tab.dataset.tab}-section`).classList.add('active');
        });
    });
}

function showMessage(id, msg, type = 'info') {
    const el = document.getElementById(id);
    if (el) {
        el.textContent = msg;
        el.className = `message show ${type}`;
        setTimeout(() => el.classList.remove('show'), 5000);
    }
}

function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function showLoading(formId, loading) {
    const form = document.getElementById(formId);
    if (!form) return;
    const btn = form.querySelector('button[type="submit"]');
    if (btn) {
        btn.disabled = loading;
        const originalText = formId === 'login-form' ? 'Se connecter' : 'Créer mon compte';
        btn.innerHTML = loading ? '<span>⏳ Chargement...</span>' : `<span>${originalText}</span><span class="btn-icon">→</span>`;
    }
}

function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email')?.value.trim();
    const password = document.getElementById('login-password')?.value;

    if (!email || !password) return showMessage('login-message', 'Tous les champs sont requis', 'error');

    if (!validateEmail(email) || !email.endsWith('@gmail.com')) {
        return showMessage('login-message', '⚠️ Utilisez votre email Gmail (@gmail.com)', 'error');
    }
    if (password.length < 6) {
        return showMessage('login-message', '⚠️ Mot de passe minimum 6 caractères', 'error');
    }

    showLoading('login-form', true);

    window.auth.signInWithEmailAndPassword(email, password)
        .then(userCredential => {
            const user = userCredential.user;
            return window.dbFirestore.collection('users').doc(user.uid).get();
        })
        .then(doc => {
            if (doc.exists) {
                showMessage('login-message', '✅ Connexion réussie !', 'success');
                setTimeout(() => {
                    showApp(doc.data());
                }, 500);
            } else {
                window.auth.signOut();
                showMessage('login-message', '⚠️ Profil utilisateur introuvable', 'error');
            }
        })
        .catch(err => {
            console.error('Erreur login:', err);
            let msg = 'Erreur de connexion';
            if (err.code === 'auth/wrong-password') msg = '❌ Mot de passe incorrect';
            else if (err.code === 'auth/user-not-found') msg = '❌ Aucun compte avec cet email';
            else if (err.code === 'auth/too-many-requests') msg = '⚠️ Trop de tentatives. Réessayez plus tard';
            showMessage('login-message', msg, 'error');
        })
        .finally(() => showLoading('login-form', false));
}

function handleRegister(e) {
    e.preventDefault();

    const prenom = document.getElementById('reg-prenom')?.value.trim();
    const nom = document.getElementById('reg-nom')?.value.trim();
    const email = document.getElementById('reg-email')?.value.trim();
    const dept = document.getElementById('reg-dept')?.value;
    const niveau = document.getElementById('reg-niveau')?.value;
    const password = document.getElementById('reg-password')?.value;
    const password2 = document.getElementById('reg-password2')?.value;
    const terms = document.getElementById('reg-terms')?.checked;

    if (!prenom || !nom) return showMessage('register-message', '⚠️ Nom et prénom requis', 'error');
    if (!validateEmail(email) || !email.endsWith('@gmail.com')) return showMessage('register-message', '⚠️ Utilisez votre email Gmail (@gmail.com)', 'error');
    if (!dept || !niveau) return showMessage('register-message', '⚠️ Sélectionnez département et niveau', 'error');
    if (password.length < 8) return showMessage('register-message', '⚠️ Mot de passe minimum 8 caractères', 'error');
    if (password !== password2) return showMessage('register-message', '⚠️ Les mots de passe ne correspondent pas', 'error');
    if (!terms) return showMessage('register-message', '⚠️ Acceptez les conditions d\'utilisation', 'error');

    showLoading('register-form', true);

    window.auth.createUserWithEmailAndPassword(email, password)
        .then(userCredential => {
            const user = userCredential.user;
            return window.dbFirestore.collection('users').doc(user.uid).set({
                uid: user.uid,
                prenom,
                nom,
                email,
                departement: dept,
                niveau,
                online: false,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        })
        .then(() => {
            showMessage('register-message', '✅ Compte créé avec succès !', 'success');
            const userData = { prenom, nom, email, departement: dept, niveau };
            setTimeout(() => {
                showApp(userData);
            }, 1000);
        })
        .catch(err => {
            console.error('Erreur inscription:', err);
            let msg = 'Erreur lors de l\'inscription';
            if (err.code === 'auth/email-already-in-use') msg = '❌ Cet email est déjà utilisé';
            else if (err.code === 'auth/weak-password') msg = '⚠️ Mot de passe trop faible';
            else if (err.code === 'auth/invalid-email') msg = '⚠️ Format d\'email invalide';
            showMessage('register-message', msg, 'error');
        })
        .finally(() => showLoading('register-form', false));
}

// utilities for logout modal
function showLogoutModal() {
    const modal = document.getElementById('logout-modal');
    if (!modal) return;
    modal.classList.add('show');
    const pwdInput = document.getElementById('logout-password');
    if (pwdInput) pwdInput.focus();
}

function hideLogoutModal() {
    const modal = document.getElementById('logout-modal');
    if (!modal) return;
    modal.classList.remove('show');
    const pwdInput = document.getElementById('logout-password');
    if (pwdInput) pwdInput.value = '';
}

function performLogout(password) {
    const user = window.auth.currentUser;
    if (!user) return;
    const cred = firebase.auth.EmailAuthProvider.credential(user.email, password);
    user.reauthenticateWithCredential(cred)
        .then(() => {
            const uid = user.uid;
            const signOut = () => window.auth.signOut().then(() => {
                console.log('✅ Déconnexion réussie');
                location.reload();
            });

            if (uid) {
                window.dbFirestore.collection('users').doc(uid).update({ online: false })
                    .catch(() => {})
                    .finally(signOut);
            } else {
                signOut();
            }
            // hide only after successful reauth
            hideLogoutModal();
        })
        .catch(err => {
            console.error('Erreur ré‑authentification avant déconnexion:', err);
            alert('Mot de passe incorrect. Veuillez réessayer.');
            // keep modal open so user can resaisir
            const pwdInput = document.getElementById('logout-password');
            if (pwdInput) {
                pwdInput.value = '';
                pwdInput.focus();
            }
        });
}

function logout() {
    const user = window.auth.currentUser;
    if (!user) return;
    showLogoutModal();
}


// Mettre à jour la présence lorsque l'utilisateur ferme l'onglet
window.addEventListener('beforeunload', () => {
    const uid = window.auth.currentUser?.uid;
    if (uid) {
        // écriture rapide sans attendre la promesse
        window.dbFirestore.collection('users').doc(uid).update({ online: false });
    }
});
function showApp(user) {
    console.log('📱 Affichage de l\'application pour:', user.email);
    document.getElementById('auth-page').style.display = 'none';
    document.getElementById('app').classList.add('show');
    
    updateUserInfo(user);
    
    // Charger les données après un petit délai
    setTimeout(() => {
        if (typeof loadBooks === 'function') loadBooks();
        if (typeof loadStats === 'function') loadStats();
        if (typeof loadFilters === 'function') loadFilters();
    }, 100);
}

function updateUserInfo(user) {
    const profileName = document.getElementById('profile-name');
    const profileEmail = document.getElementById('profile-email');
    const profileMeta = document.getElementById('profile-meta');
    const profileAvatar = document.getElementById('profile-avatar');

    if (profileName) profileName.textContent = `${user.prenom || ''} ${user.nom || ''}`.trim();
    if (profileEmail) profileEmail.textContent = user.email || '';

    if (profileAvatar) {
        const initiales = `${user.prenom?.charAt(0) || ''}${user.nom?.charAt(0) || ''}`.toUpperCase();
        profileAvatar.textContent = initiales;
    }

    if (profileMeta) {
        const deptNames = { 
            'GI': 'Génie Informatique', 
            'GC': 'Génie Civil', 
            'GM': 'Génie Mécanique', 
            'GE': 'Génie Électrique' 
        };
        const dept = deptNames[user.departement] || user.departement || 'Inconnu';
        profileMeta.textContent = `${dept} • ${user.niveau || 'Inconnu'}`;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    console.log('🎬 Initialisation de l\'authentification...');
    
    initAuthTabs();

    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
        console.log('✅ Formulaire de connexion prêt');
    }
    
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
        console.log('✅ Formulaire d\'inscription prêt');
    }

    // Vérification de l'état d'authentification
    // setup logout modal handlers
    const logoutConfirm = document.getElementById('logout-confirm-btn');
    const logoutCancel = document.getElementById('logout-cancel-btn');
    if (logoutConfirm) {
        logoutConfirm.addEventListener('click', () => {
            const pwd = document.getElementById('logout-password')?.value;
            if (pwd) performLogout(pwd);
        });
    }
    if (logoutCancel) {
        logoutCancel.addEventListener('click', () => {
            hideLogoutModal();
        });
    }

    if (window.auth) {
        window.auth.onAuthStateChanged(user => {
            if (user) {
                console.log('👤 Utilisateur déjà connecté:', user.email);
                // présence en ligne
                window.dbFirestore.collection('users').doc(user.uid).update({ online: true }).catch(() => {});
                // mettre à jour présence
                window.dbFirestore.collection('users').doc(user.uid).update({ online: true })
                    .catch(() => {}); // ignore
                window.dbFirestore.collection('users').doc(user.uid).get()
                    .then(doc => {
                        if (doc.exists) {
                            showApp(doc.data());
                        } else {
                            console.warn('⚠️ Profil Firestore introuvable');
                            window.auth.signOut();
                        }
                    })
                    .catch(err => {
                        console.error('❌ Erreur chargement profil:', err);
                        window.auth.signOut();
                    });
            } else {
                console.log('🔓 Aucun utilisateur connecté');
                document.getElementById('auth-page').style.display = 'block';
                document.getElementById('app').classList.remove('show');
            }
        });
        console.log('✅ Écouteur onAuthStateChanged attaché');
    } else {
        console.error('❌ window.auth n\'est pas défini - Firebase pas chargé');
        alert('⚠️ Erreur : Firebase n\'est pas chargé. Vérifiez votre connexion Internet.');
    }
});