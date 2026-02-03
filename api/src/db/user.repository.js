// db/user.repository.js
const { pool } = require('../config/postgres');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

class UserRepository {
  /**
   * Créer un utilisateur
   */
  async createUser(email, password, displayName = null) {
    const client = await pool.connect();
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const uid = uuidv4();
      
      const result = await client.query(
        'INSERT INTO users (uid, email, password, display_name) VALUES ($1, $2, $3, $4) RETURNING *',
        [uid, email, hashedPassword, displayName]
      );
      
      return result.rows[0];
    } finally {
      client.release();
    }
  }

  /**
   * Trouver un utilisateur par email
   */
  async findByEmail(email) {
    const client = await pool.connect();
    try {
      const result = await client.query(
        'SELECT * FROM users WHERE email = $1',
        [email]
      );
      return result.rows[0] || null;
    } finally {
      client.release();
    }
  }

  /**
   * Trouver un utilisateur par UID
   */
  async findByUid(uid) {
    const client = await pool.connect();
    try {
      const result = await client.query(
        'SELECT * FROM users WHERE uid = $1',
        [uid]
      );
      return result.rows[0] || null;
    } finally {
      client.release();
    }
  }

  /**
   * Mettre à jour un utilisateur
   */
  async updateUser(uid, updates) {
    const client = await pool.connect();
    try {
      const { email, password, displayName } = updates;
      const fields = [];
      const values = [];
      let paramCount = 1;

      if (email) {
        fields.push(`email = $${paramCount++}`);
        values.push(email);
      }
      if (password) {
        const hashedPassword = await bcrypt.hash(password, 10);
        fields.push(`password = $${paramCount++}`);
        values.push(hashedPassword);
      }
      if (displayName !== undefined) {
        fields.push(`display_name = $${paramCount++}`);
        values.push(displayName);
      }

      fields.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(uid);

      const query = `
        UPDATE users 
        SET ${fields.join(', ')}
        WHERE uid = $${paramCount}
        RETURNING *
      `;

      const result = await client.query(query, values);
      return result.rows[0] || null;
    } finally {
      client.release();
    }
  }
  async getAllUsers() {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT uid, email, display_name, created_at, updated_at 
       FROM users 
       ORDER BY created_at DESC`
    );
    return result.rows;
  } finally {
    client.release();
  }
}

  /**
   * Vérifier le mot de passe
   */
  async verifyPassword(email, password) {
    const user = await this.findByEmail(email);
    if (!user) return null;

    const isValid = await bcrypt.compare(password, user.password);
    return isValid ? user : null;
  }

  /**
   * Incrémenter les tentatives de connexion
   */
  async incrementLoginAttempts(uid) {
    const client = await pool.connect();
    try {
      const result = await client.query(
        `UPDATE users 
         SET login_attempts = login_attempts + 1, updated_at = CURRENT_TIMESTAMP 
         WHERE uid = $1 
         RETURNING *`,
        [uid]
      );
      return result.rows[0] || null;
    } finally {
      client.release();
    }
  }

  /**
   * Réinitialiser les tentatives de connexion
   */
  async resetLoginAttempts(uid) {
    const client = await pool.connect();
    try {
      const result = await client.query(
        `UPDATE users 
         SET login_attempts = 0, blocked_until = NULL, updated_at = CURRENT_TIMESTAMP 
         WHERE uid = $1 
         RETURNING *`,
        [uid]
      );
      return result.rows[0] || null;
    } finally {
      client.release();
    }
  }
}

module.exports = new UserRepository();