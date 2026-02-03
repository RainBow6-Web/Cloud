const { checkInternetConnection } = require('../utils/internet');
const firebaseAuth = require('./firebase-auth');
const localAuth = require('./local-auth');
const { initDatabase } = require('../config/postgres');

class AuthService {
  constructor() {
    this.currentProvider = null;
    this.maxLoginAttempts = 3; // Limite par défaut
    this.postgresInitialized = false;
    // Stockage des tentatives en mémoire (fonctionne pour Firebase et Local)
    this.loginAttempts = new Map(); // email -> { attempts: number, blockedUntil: Date | null }
    
    // Configuration de la durée de vie de session (en heures)
    this.sessionDuration = 24; // Par défaut 24 heures
    this.blockDuration = 30; // Durée de blocage en minutes
  }

  // ------------------- Gestion de la durée de session -------------------
  
  // Définir la durée de vie de session (en heures)
  setSessionDuration(hours) {
    if (hours < 1) hours = 1; // Minimum 1 heure
    if (hours > 720) hours = 720; // Maximum 30 jours
    this.sessionDuration = hours;
    // Mettre à jour aussi dans local-auth
    localAuth.setSessionDuration(hours);
    return this.sessionDuration;
  }

  // Récupérer la durée de session actuelle
  getSessionDuration() {
    return this.sessionDuration;
  }

  // Définir la durée de blocage (en minutes)
  setBlockDuration(minutes) {
    if (minutes < 1) minutes = 1; // Minimum 1 minute
    if (minutes > 1440) minutes = 1440; // Maximum 24 heures
    this.blockDuration = minutes;
    return this.blockDuration;
  }

  // Récupérer la durée de blocage actuelle
  getBlockDuration() {
    return this.blockDuration;
  }

  // Récupérer toute la configuration de session
  getSessionConfig() {
    return {
      sessionDurationHours: this.sessionDuration,
      sessionDurationFormatted: this.formatDuration(this.sessionDuration * 60),
      blockDurationMinutes: this.blockDuration,
      blockDurationFormatted: this.formatDuration(this.blockDuration),
      maxLoginAttempts: this.maxLoginAttempts
    };
  }

  // Formater la durée en texte lisible
  formatDuration(minutes) {
    if (minutes < 60) return `${minutes} minute(s)`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours < 24) return mins > 0 ? `${hours}h ${mins}min` : `${hours} heure(s)`;
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    return remainingHours > 0 ? `${days} jour(s) ${remainingHours}h` : `${days} jour(s)`;
  }

  // Permet de changer la limite dynamiquement
  setMaxLoginAttempts(n) {
    this.maxLoginAttempts = n;
    return this.maxLoginAttempts;
  }

  // Récupérer la limite actuelle
  getMaxLoginAttempts() {
    return this.maxLoginAttempts;
  }

  // ------------------- Gestion des tentatives (unifié) -------------------
  getAttempts(email) {
    return this.loginAttempts.get(email) || { attempts: 0, blockedUntil: null };
  }

  incrementAttempts(email) {
    const current = this.getAttempts(email);
    current.attempts += 1;
    if (current.attempts >= this.maxLoginAttempts) {
      current.blockedUntil = new Date(Date.now() + this.blockDuration * 60 * 1000); // Durée configurable
    }
    this.loginAttempts.set(email, current);
    return current;
  }

  resetAttempts(email) {
    this.loginAttempts.delete(email);
  }

  isBlocked(email) {
    const data = this.getAttempts(email);
    if (data.attempts >= this.maxLoginAttempts) {
      // Vérifier si le blocage a expiré
      if (data.blockedUntil && new Date() > data.blockedUntil) {
        this.resetAttempts(email);
        return false;
      }
      return true;
    }
    return false;
  }

  async selectProvider() {
    const hasInternet = await checkInternetConnection();
    
    if (hasInternet) {
      this.currentProvider = 'firebase';
      console.log('🌐 Connexion Internet détectée - Utilisation de Firebase');
    } else {
      this.currentProvider = 'local';
      console.log('📴 Pas de connexion Internet - Utilisation de PostgreSQL local');
      
      // Initialiser PostgreSQL seulement si nécessaire
      if (!this.postgresInitialized) {
        const dbReady = await initDatabase();
        if (dbReady) {
          this.postgresInitialized = true;
        } else {
          throw new Error('PostgreSQL non disponible et Firebase hors ligne');
        }
      }
    }
    
    return this.currentProvider;
  }

  // ------------------- Inscription -------------------
  async register(email, password, displayName = null) {
    const provider = await this.selectProvider();
    try {
      if (provider === 'firebase') {
        return await firebaseAuth.register(email, password, displayName);
      } else {
        return await localAuth.register(email, password, displayName);
      }
    } catch (error) {
      console.error(`Erreur inscription (${provider}):`, error.message);
      throw error;
    }
  }

  // ------------------- Connexion -------------------
  async login(email, password) {
    const provider = await this.selectProvider();
    
    // Vérifier si le compte est bloqué (fonctionne pour Firebase ET Local)
    if (this.isBlocked(email)) {
      const data = this.getAttempts(email);
      throw new Error(`Compte bloqué : trop de tentatives de connexion (${data.attempts}/${this.maxLoginAttempts})`);
    }

    try {
      if (provider === 'firebase') {
        // Firebase: vérifier l'utilisateur existe
        const user = await firebaseAuth.getUserByEmail(email);
        if (!user) {
          this.incrementAttempts(email);
          const data = this.getAttempts(email);
          if (data.attempts >= this.maxLoginAttempts) {
            throw new Error(`Compte bloqué : trop de tentatives de connexion (${data.attempts}/${this.maxLoginAttempts})`);
          }
          throw new Error(`Email ou mot de passe incorrect (tentative ${data.attempts}/${this.maxLoginAttempts})`);
        }
        
        // Vérifier le mot de passe via API REST Firebase
        const verifyResult = await firebaseAuth.verifyPassword(email, password);
        
        if (!verifyResult.success) {
          this.incrementAttempts(email);
          const data = this.getAttempts(email);
          if (data.attempts >= this.maxLoginAttempts) {
            throw new Error(`Compte bloqué : trop de tentatives de connexion (${data.attempts}/${this.maxLoginAttempts})`);
          }
          throw new Error(`Email ou mot de passe incorrect (tentative ${data.attempts}/${this.maxLoginAttempts})`);
        }
        
        // Réinitialiser les tentatives si succès
        this.resetAttempts(email);
        return await firebaseAuth.login(user.uid);
        
      } else {
        // PostgreSQL Local: vérification complète
        const user = await localAuth.getUserByEmail(email);
        if (!user) {
          this.incrementAttempts(email);
          const data = this.getAttempts(email);
          if (data.attempts >= this.maxLoginAttempts) {
            throw new Error(`Compte bloqué : trop de tentatives de connexion (${data.attempts}/${this.maxLoginAttempts})`);
          }
          throw new Error(`Email ou mot de passe incorrect (tentative ${data.attempts}/${this.maxLoginAttempts})`);
        }

        // Vérifier le mot de passe
        const isValid = await localAuth.checkPassword(user, password);
        if (!isValid) {
          this.incrementAttempts(email);
          const data = this.getAttempts(email);
          // Aussi mettre à jour en base de données pour persistance
          await localAuth.incrementLoginAttempts(user.uid);
          if (data.attempts >= this.maxLoginAttempts) {
            throw new Error(`Compte bloqué : trop de tentatives de connexion (${data.attempts}/${this.maxLoginAttempts})`);
          }
          throw new Error(`Email ou mot de passe incorrect (tentative ${data.attempts}/${this.maxLoginAttempts})`);
        }

        // Réinitialiser les tentatives si succès
        this.resetAttempts(email);
        await localAuth.resetLoginAttempts(user.uid);
        
        // Générer le token
        const token = localAuth.generateToken(user.uid, user.email);
        return {
          uid: user.uid,
          email: user.email,
          displayName: user.display_name,
          token
        };
      }
    } catch (error) {
      console.error(`Erreur connexion (${provider}):`, error.message);
      throw error;
    }
  }

  // ------------------- Mise à jour utilisateur -------------------
  async updateUser(uid, updates) {
    const provider = await this.selectProvider();
    try {
      if (provider === 'firebase') {
        return await firebaseAuth.modify(uid, updates);
      } else {
        return await localAuth.updateUser(uid, updates);
      }
    } catch (error) {
      console.error(`Erreur mise à jour (${provider}):`, error.message);
      throw error;
    }
  }

  // ------------------- Lister tous les utilisateurs -------------------
  async listAllUsers() {
    const provider = await this.selectProvider();
    try {
      if (provider === 'firebase') {
        return await firebaseAuth.listAllUsers();
      } else {
        return await localAuth.listAllUsers();
      }
    } catch (error) {
      console.error(`Erreur listAllUsers (${provider}):`, error.message);
      throw error;
    }
  }

  // ------------------- Réinitialiser le blocage -------------------
  async resetLoginAttempts(uid, email = null) {
    const provider = await this.selectProvider();
    try {
      // Si on a l'email, réinitialiser en mémoire
      if (email) {
        this.resetAttempts(email);
      }

      if (provider === 'firebase') {
        // Pour Firebase, trouver l'email via l'UID
        const users = await firebaseAuth.listAllUsers();
        const user = users.find(u => u.uid === uid);
        if (user && user.email) {
          this.resetAttempts(user.email);
        }
        return { 
          message: 'Blocage réinitialisé',
          uid,
          provider: 'firebase'
        };
      } else {
        // Pour Local, réinitialiser en base et trouver l'email
        const user = await localAuth.getUserByUid(uid);
        if (user && user.email) {
          this.resetAttempts(user.email);
        }
        await localAuth.resetLoginAttempts(uid);
        return { 
          message: 'Blocage réinitialisé',
          uid,
          provider: 'local'
        };
      }
    } catch (error) {
      console.error(`Erreur resetLoginAttempts (${provider}):`, error.message);
      throw error;
    }
  }

  // ------------------- Réinitialiser par email -------------------
  async resetLoginAttemptsByEmail(email) {
    this.resetAttempts(email);
    return {
      message: 'Blocage réinitialisé',
      email,
      attempts: 0
    };
  }

  // ------------------- Obtenir le statut des tentatives -------------------
  getLoginAttemptsStatus(email) {
    const data = this.getAttempts(email);
    return {
      email,
      attempts: data.attempts,
      maxAttempts: this.maxLoginAttempts,
      isBlocked: data.attempts >= this.maxLoginAttempts,
      blockedUntil: data.blockedUntil
    };
  }

  // ------------------- Vérifier un token -------------------
  async verifyToken(token) {
    const provider = await this.selectProvider();
    try {
      if (provider === 'firebase') {
        return await firebaseAuth.verifyToken(token);
      } else {
        return await localAuth.verifyToken(token);
      }
    } catch (error) {
      console.error(`Erreur vérification token (${provider}):`, error.message);
      throw error;
    }
  }

  // ------------------- Détails Firebase (forcer Firebase) -------------------
  async getFirebaseUsers() {
    try {
      const hasInternet = await checkInternetConnection();
      if (!hasInternet) {
        throw new Error('Connexion Internet requise pour accéder à Firebase');
      }
      return await firebaseAuth.listAllUsers();
    } catch (error) {
      console.error('Erreur getFirebaseUsers:', error.message);
      throw error;
    }
  }

  // ------------------- Détails PostgreSQL (forcer local) -------------------
  async getPostgresUsers() {
    try {
      // Initialiser PostgreSQL si nécessaire
      if (!this.postgresInitialized) {
        const dbReady = await initDatabase();
        if (dbReady) {
          this.postgresInitialized = true;
        } else {
          throw new Error('PostgreSQL non disponible');
        }
      }
      return await localAuth.listAllUsers();
    } catch (error) {
      console.error('Erreur getPostgresUsers:', error.message);
      throw error;
    }
  }

  // ------------------- Synchronisation Firebase → PostgreSQL -------------------
  async syncFirebaseToPostgres() {
    try {
      const hasInternet = await checkInternetConnection();
      if (!hasInternet) {
        throw new Error('Connexion Internet requise pour la synchronisation');
      }

      // Initialiser PostgreSQL
      if (!this.postgresInitialized) {
        const dbReady = await initDatabase();
        if (dbReady) {
          this.postgresInitialized = true;
        } else {
          throw new Error('PostgreSQL non disponible');
        }
      }

      // Récupérer les utilisateurs Firebase
      const firebaseUsers = await firebaseAuth.listAllUsers();
      
      // Récupérer les utilisateurs locaux
      const localUsers = await localAuth.listAllUsers();
      const localEmails = localUsers.map(u => u.email);

      const results = {
        synced: [],
        skipped: [],
        errors: []
      };

      for (const fbUser of firebaseUsers) {
        try {
          if (localEmails.includes(fbUser.email)) {
            results.skipped.push({
              email: fbUser.email,
              reason: 'Utilisateur déjà existant en local'
            });
          } else {
            // Créer l'utilisateur en local avec un mot de passe temporaire
            // Note: Firebase ne stocke pas les mots de passe en clair
            const tempPassword = 'sync_' + Date.now() + '_' + Math.random().toString(36).substring(7);
            await localAuth.register(fbUser.email, tempPassword, fbUser.displayName);
            results.synced.push({
              email: fbUser.email,
              displayName: fbUser.displayName,
              firebaseUid: fbUser.uid
            });
          }
        } catch (err) {
          results.errors.push({
            email: fbUser.email,
            error: err.message
          });
        }
      }

      return {
        totalFirebase: firebaseUsers.length,
        totalLocal: localUsers.length,
        ...results
      };
    } catch (error) {
      console.error('Erreur syncFirebaseToPostgres:', error.message);
      throw error;
    }
  }

  // ------------------- Synchronisation PostgreSQL → Firebase -------------------
  async syncPostgresToFirebase() {
    try {
      const hasInternet = await checkInternetConnection();
      if (!hasInternet) {
        throw new Error('Connexion Internet requise pour la synchronisation');
      }

      // Initialiser PostgreSQL
      if (!this.postgresInitialized) {
        const dbReady = await initDatabase();
        if (dbReady) {
          this.postgresInitialized = true;
        } else {
          throw new Error('PostgreSQL non disponible');
        }
      }

      // Récupérer les utilisateurs locaux
      const localUsers = await localAuth.listAllUsers();
      
      // Récupérer les utilisateurs Firebase
      const firebaseUsers = await firebaseAuth.listAllUsers();
      const firebaseEmails = firebaseUsers.map(u => u.email);

      const results = {
        synced: [],
        skipped: [],
        errors: []
      };

      for (const localUser of localUsers) {
        try {
          if (firebaseEmails.includes(localUser.email)) {
            results.skipped.push({
              email: localUser.email,
              reason: 'Utilisateur déjà existant sur Firebase'
            });
          } else {
            // Créer l'utilisateur sur Firebase
            const tempPassword = 'sync_' + Date.now() + '_' + Math.random().toString(36).substring(7);
            await firebaseAuth.register(localUser.email, tempPassword, localUser.displayName);
            results.synced.push({
              email: localUser.email,
              displayName: localUser.displayName,
              localUid: localUser.uid
            });
          }
        } catch (err) {
          results.errors.push({
            email: localUser.email,
            error: err.message
          });
        }
      }

      return {
        totalLocal: localUsers.length,
        totalFirebase: firebaseUsers.length,
        ...results
      };
    } catch (error) {
      console.error('Erreur syncPostgresToFirebase:', error.message);
      throw error;
    }
  }

  getCurrentProvider() {
    return this.currentProvider;
  }
}

module.exports = new AuthService();
