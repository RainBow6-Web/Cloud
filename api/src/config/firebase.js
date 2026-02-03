// config/firebase.js
const admin = require('firebase-admin');
require('dotenv').config();

const serviceAccount = require('../serviceAccountKey.json');

try {
  // Vérifie si Firebase n'a pas déjà été initialisé
  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      databaseURL: process.env.FIREBASE_DATABASE_URL
    });
    console.log('✅ Firebase connecté avec succès !');
  } else {
    console.log('✅ Firebase déjà initialisé.');
  }
} catch (error) {
  console.error('❌ Erreur lors de la connexion à Firebase :', error.message);
}

const auth = admin.auth();
const db = admin.firestore();

module.exports = { admin, auth, db };
