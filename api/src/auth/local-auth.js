// auth/local-auth.js
const userRepository = require('../db/user.repository');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

class LocalAuthService {
  constructor() {
    // Durée de session en heures (configurable)
    this.sessionDurationHours = 24;
  }

  /**
   * Définir la durée de session (en heures)
   */
  setSessionDuration(hours) {
    this.sessionDurationHours = hours;
    return this.sessionDurationHours;
  }

  /**
   * Récupérer la durée de session actuelle
   */
  getSessionDuration() {
    return this.sessionDurationHours;
  }
  /**
   * Inscription locale
   */
  async register(email, password, displayName = null) {
    try {
      // Vérifier si l'utilisateur existe déjà
      const existingUser = await userRepository.findByEmail(email);
      if (existingUser) {
        throw new Error('Un utilisateur avec cet email existe déjà');
      }

      const user = await userRepository.createUser(email, password, displayName);
      
      // Générer un token JWT
      const token = this.generateToken(user.uid, user.email);

      return {
        uid: user.uid,
        email: user.email,
        displayName: user.display_name,
        token
      };
    } catch (error) {
      throw new Error(`Local register error: ${error.message}`);
    }
  }

  /**
   * Connexion locale
   */
  async login(email, password) {
    try {
      const user = await userRepository.verifyPassword(email, password);
      
      if (!user) {
        throw new Error('Email ou mot de passe incorrect');
      }

      // Générer un token JWT
      const token = this.generateToken(user.uid, user.email);

      return {
        uid: user.uid,
        email: user.email,
        displayName: user.display_name,
        token
      };
    } catch (error) {
      throw new Error(`Local login error: ${error.message}`);
    }
  }

  /**
   * Récupérer un utilisateur par email
   */
  async getUserByEmail(email) {
    try {
      const user = await userRepository.findByEmail(email);
      return user || null;
    } catch (error) {
      throw new Error(`Local getUserByEmail error: ${error.message}`);
    }
  }

  /**
   * Récupérer un utilisateur par UID
   */
  async getUserByUid(uid) {
    try {
      const user = await userRepository.findByUid(uid);
      return user || null;
    } catch (error) {
      throw new Error(`Local getUserByUid error: ${error.message}`);
    }
  }

  /**
   * Vérifier le mot de passe
   */
  async checkPassword(user, password) {
    try {
      const bcrypt = require('bcrypt');
      return await bcrypt.compare(password, user.password);
    } catch (error) {
      return false;
    }
  }

  /**
   * Incrémenter les tentatives de connexion
   */
  async incrementLoginAttempts(uid) {
    try {
      await userRepository.incrementLoginAttempts(uid);
    } catch (error) {
      console.error('Erreur incrementLoginAttempts:', error.message);
    }
  }

  /**
   * Réinitialiser les tentatives de connexion
   */
  async resetLoginAttempts(uid) {
    try {
      await userRepository.resetLoginAttempts(uid);
    } catch (error) {
      console.error('Erreur resetLoginAttempts:', error.message);
    }
  }

  /**
 * Lister tous les utilisateurs
 */

async listAllUsers() {
  try {
    const users = await userRepository.getAllUsers(); // Récupère tous les utilisateurs de la DB
    return users.map(user => ({
      uid: user.uid,
      email: user.email,
      displayName: user.display_name,
      createdAt: user.created_at
    }));
  } catch (error) {
    throw new Error(`Local listAllUsers error: ${error.message}`);
  }
}


  /**
   * Mettre à jour un utilisateur local
   */
  async updateUser(uid, updates) {
    try {
      const user = await userRepository.updateUser(uid, {
        email: updates.email,
        password: updates.password,
        displayName: updates.displayName
      });

      if (!user) {
        throw new Error('Utilisateur non trouvé');
      }

      return {
        uid: user.uid,
        email: user.email,
        displayName: user.display_name
      };
    } catch (error) {
      throw new Error(`Local update error: ${error.message}`);
    }
  }

  /**
   * Générer un token JWT
   */
  generateToken(uid, email) {
    const expiresIn = `${this.sessionDurationHours}h`;
    return jwt.sign(
      { uid, email },
      JWT_SECRET,
      { expiresIn }
    );
  }

  /**
   * Vérifier un token JWT
   */
  verifyToken(token) {
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch (error) {
      throw new Error(`Token verification error: ${error.message}`);
    }
  }
}

module.exports = new LocalAuthService();