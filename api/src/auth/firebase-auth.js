// firebase-auth-service.js
const admin = require('firebase-admin');
const { checkInternetConnection } = require('../utils/internet');
const localAuth = require('./local-auth'); // fallback local
const serviceAccount = require('./serviceAccountKey.json');

// Clé API Firebase (à mettre dans .env en production)
const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY || '';

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
  console.log('✅ Firebase Admin connecté');
}

class FirebaseAuthService {

  // ------------------- Vérifier le provider (Firebase ou local) -------------------
  async _getProvider() {
    const hasInternet = await checkInternetConnection();
    if (!hasInternet) {
      console.warn('📴 Pas de connexion Internet - Firebase indisponible');
      return 'local';
    }
    return 'firebase';
  }

  // ------------------- Vérifier le mot de passe via API REST Firebase -------------------
  async verifyPassword(email, password) {
    if (!FIREBASE_API_KEY) {
      console.warn('⚠️ FIREBASE_API_KEY non configurée - vérification mot de passe ignorée');
      return { success: true, message: 'API Key non configurée' };
    }

    try {
      const response = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            password,
            returnSecureToken: true
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        // Erreur Firebase Auth
        return { 
          success: false, 
          error: data.error?.message || 'Identifiants invalides'
        };
      }

      return { 
        success: true, 
        uid: data.localId,
        idToken: data.idToken 
      };
    } catch (error) {
      console.error('Erreur vérification Firebase:', error.message);
      return { success: false, error: error.message };
    }
  }

  // ------------------- Inscription -------------------
  async register(email, password, displayName) {
    const provider = await this._getProvider();
    if (provider === 'local') {
      return await localAuth.register(email, password, displayName);
    }

    try {
      const userData = { email, password };
      if (displayName) userData.displayName = displayName;

      const userRecord = await admin.auth().createUser(userData);
      return {
        uid: userRecord.uid,
        email: userRecord.email,
        displayName: userRecord.displayName || null,
        createdAt: userRecord.metadata.creationTime
      };
    } catch (error) {
      throw new Error(`Firebase register error: ${error.message}`);
    }
  }

  // ------------------- Login (token personnalisé) -------------------
  async login(uid) {
    const provider = await this._getProvider();
    if (provider === 'local') {
      return await localAuth.login(uid);
    }

    try {
      const token = await admin.auth().createCustomToken(uid);
      return { uid, token };
    } catch (error) {
      throw new Error(`Firebase login error: ${error.message}`);
    }
  }

  // ------------------- Mise à jour utilisateur -------------------
  async modify(uid, updates) {
    const provider = await this._getProvider();
    if (provider === 'local') {
      return await localAuth.updateUser(uid, updates);
    }

    try {
      const allowedFields = ['email', 'password', 'displayName'];
      const data = {};
      for (const key of allowedFields) {
        if (updates[key]) data[key] = updates[key];
      }

      const updatedUser = await admin.auth().updateUser(uid, data);
      return {
        uid: updatedUser.uid,
        email: updatedUser.email,
        displayName: updatedUser.displayName || null
      };
    } catch (error) {
      throw new Error(`Firebase modify error: ${error.message}`);
    }
  }

  // ------------------- Lister tous les utilisateurs -------------------
  async listAllUsers(nextPageToken) {
    const provider = await this._getProvider();
    if (provider === 'local') {
      return await localAuth.listAllUsers();
    }

    try {
      const usersList = [];
      const result = await admin.auth().listUsers(1000, nextPageToken);

      result.users.forEach(userRecord => {
        usersList.push({
          uid: userRecord.uid,
          email: userRecord.email,
          displayName: userRecord.displayName || null,
          createdAt: userRecord.metadata.creationTime
        });
      });

      if (result.pageToken) {
        usersList.push(...(await this.listAllUsers(result.pageToken)));
      }

      return usersList;
    } catch (error) {
      throw new Error(`Firebase listAllUsers error: ${error.message}`);
    }
  }

  // ------------------- Récupérer un utilisateur par email -------------------
  async getUserByEmail(email) {
    const provider = await this._getProvider();

    if (provider === 'local') {
      const users = await localAuth.listAllUsers();
      return users.find(u => u.email === email) || null;
    }

    try {
      const userRecord = await admin.auth().getUserByEmail(email);
      return {
        uid: userRecord.uid,
        email: userRecord.email,
        displayName: userRecord.displayName || null,
        createdAt: userRecord.metadata.creationTime
      };
    } catch (error) {
      if (error.code === 'auth/user-not-found') return null;
      throw new Error(`Firebase getUserByEmail error: ${error.message}`);
    }
  }

  // ------------------- Provider actuel -------------------
  getCurrentProvider() {
    return 'firebase';
  }
}

module.exports = new FirebaseAuthService();
