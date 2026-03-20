// firebase.js - VERSION COMPAT

const firebaseConfig = {
  apiKey: "AIzaSyA8P6W4d5r6B3sA02WSZyuMclEIs9bVL9I",
  authDomain: "benotude-pwa.firebaseapp.com",
  projectId: "benotude-pwa",
  storageBucket: "benotude-pwa.firebasestorage.app",
  messagingSenderId: "683040386531",
  appId: "1:683040386531:web:727268957f85ca966644d6",
  measurementId: "G-3WKHBP7GH8"
};

firebase.initializeApp(firebaseConfig);

window.auth = firebase.auth();
window.dbFirestore = firebase.firestore();

console.log("Firebase compat chargé (v8 style)");