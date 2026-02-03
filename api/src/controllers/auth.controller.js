const authService = require('../auth/auth.service');
const { showTablesWithDescription } = require('../config/postgres');

class AuthController {
  // ------------------- Inscription -------------------
  async register(req, res) {
    try {
      const { email, password, displayName } = req.query;

      if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Email et mot de passe requis' });
      }

      if (password.length < 6) {
        return res.status(400).json({ success: false, message: 'Le mot de passe doit contenir au moins 6 caractères' });
      }

      const result = await authService.register(email, password, displayName);
      const provider = authService.getCurrentProvider();

      res.status(201).json({
        success: true,
        message: 'Inscription réussie',
        provider,
        data: result
      });
    } catch (error) {
      console.error('Erreur inscription:', error);
      res.status(400).json({ success: false, message: error.message });
    }
  }

  // ------------------- Connexion -------------------
  async login(req, res) {
    try {
      const { email, password } = req.query;

      if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Email et mot de passe requis' });
      }

      const result = await authService.login(email, password);
      const provider = authService.getCurrentProvider();

      res.status(200).json({
        success: true,
        message: 'Connexion réussie',
        provider,
        data: result
      });
    } catch (error) {
      console.error('Erreur connexion:', error);
      res.status(401).json({ success: false, message: error.message });
    }
  }

  // ------------------- Mise à jour utilisateur -------------------
  async updateUser(req, res) {
    try {
      const { uid } = req.params;
      const updates = req.query;

      if (!uid) {
        return res.status(400).json({ success: false, message: 'UID utilisateur requis' });
      }

      const result = await authService.updateUser(uid, updates);
      const provider = authService.getCurrentProvider();

      res.status(200).json({
        success: true,
        message: 'Mise à jour réussie',
        provider,
        data: result
      });
    } catch (error) {
      console.error('Erreur mise à jour:', error);
      res.status(400).json({ success: false, message: error.message });
    }
  }

  // ------------------- Lister tous les utilisateurs -------------------
  async listUsers(req, res) {
    try {
      const usersList = await authService.listAllUsers();

      res.status(200).json({
        success: true,
        message: 'Liste des utilisateurs',
        data: usersList
      });
    } catch (error) {
      console.error('Erreur liste utilisateurs:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ------------------- Réinitialiser blocage login -------------------
  async resetLoginAttempts(req, res) {
    try {
      const { uid } = req.params;

      if (!uid) return res.status(400).json({ success: false, message: 'UID requis' });

      const result = await authService.resetLoginAttempts(uid);

      res.status(200).json({
        success: true,
        message: 'Blocage réinitialisé',
        data: result
      });
    } catch (error) {
      console.error('Erreur resetLoginAttempts:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ------------------- Réinitialiser blocage par email -------------------
  async resetLoginAttemptsByEmail(req, res) {
    try {
      const { email } = req.query;

      if (!email) return res.status(400).json({ success: false, message: 'Email requis' });

      const result = await authService.resetLoginAttemptsByEmail(email);

      res.status(200).json({
        success: true,
        message: 'Blocage réinitialisé',
        data: result
      });
    } catch (error) {
      console.error('Erreur resetLoginAttemptsByEmail:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ------------------- Statut des tentatives pour un email -------------------
  async getLoginAttemptsStatus(req, res) {
    try {
      const { email } = req.query;

      if (!email) return res.status(400).json({ success: false, message: 'Email requis' });

      const result = authService.getLoginAttemptsStatus(email);

      res.status(200).json({
        success: true,
        message: 'Statut des tentatives de connexion',
        data: result
      });
    } catch (error) {
      console.error('Erreur getLoginAttemptsStatus:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ------------------- Statut du provider -------------------
  async checkStatus(req, res) {
    try {
      const provider = authService.getCurrentProvider();

      res.status(200).json({
        success: true,
        provider,
        message: provider === 'firebase' ? 'Connecté à Firebase' : 'Mode hors ligne - PostgreSQL local'
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ------------------- Détails Firebase -------------------
  async getFirebaseUsers(req, res) {
    try {
      const users = await authService.getFirebaseUsers();

      res.status(200).json({
        success: true,
        message: 'Utilisateurs Firebase récupérés',
        provider: 'firebase',
        data: {
          users,
          count: users.length
        }
      });
    } catch (error) {
      console.error('Erreur getFirebaseUsers:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ------------------- Détails PostgreSQL -------------------
  async getPostgresUsers(req, res) {
    try {
      const users = await authService.getPostgresUsers();

      res.status(200).json({
        success: true,
        message: 'Utilisateurs PostgreSQL récupérés',
        provider: 'postgres',
        data: {
          users,
          count: users.length
        }
      });
    } catch (error) {
      console.error('Erreur getPostgresUsers:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ------------------- Synchronisation Firebase → PostgreSQL -------------------
  async syncFirebaseToPostgres(req, res) {
    try {
      const result = await authService.syncFirebaseToPostgres();

      res.status(200).json({
        success: true,
        message: 'Synchronisation Firebase → PostgreSQL terminée',
        data: result
      });
    } catch (error) {
      console.error('Erreur syncFirebaseToPostgres:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ------------------- Synchronisation PostgreSQL → Firebase -------------------
  async syncPostgresToFirebase(req, res) {
    try {
      const result = await authService.syncPostgresToFirebase();

      res.status(200).json({
        success: true,
        message: 'Synchronisation PostgreSQL → Firebase terminée',
        data: result
      });
    } catch (error) {
      console.error('Erreur syncPostgresToFirebase:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ------------------- Configurer la limite de tentatives -------------------
  async setLoginAttemptsLimit(req, res) {
    try {
      const { limit } = req.query;

      if (!limit || isNaN(parseInt(limit))) {
        return res.status(400).json({
          success: false,
          message: 'Limite invalide. Doit être un nombre entier.'
        });
      }

      const newLimit = parseInt(limit);
      if (newLimit < 1 || newLimit > 100) {
        return res.status(400).json({
          success: false,
          message: 'Limite doit être entre 1 et 100'
        });
      }

      const result = authService.setMaxLoginAttempts(newLimit);

      res.status(200).json({
        success: true,
        message: `Limite de tentatives mise à jour: ${result}`,
        data: {
          maxLoginAttempts: result
        }
      });
    } catch (error) {
      console.error('Erreur setLoginAttemptsLimit:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ------------------- Récupérer la configuration des tentatives -------------------
  async getLoginAttemptsConfig(req, res) {
    try {
      const maxAttempts = authService.getMaxLoginAttempts();

      res.status(200).json({
        success: true,
        message: 'Configuration des tentatives de connexion',
        data: {
          maxLoginAttempts: maxAttempts,
          description: 'Nombre maximum de tentatives de connexion avant blocage du compte'
        }
      });
    } catch (error) {
      console.error('Erreur getLoginAttemptsConfig:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ------------------- Afficher les tables PostgreSQL -------------------
  async getPostgresTables(req, res) {
    try {
      const { pool } = require('../config/postgres');
      let client;
      
      try {
        client = await pool.connect();
        
        // Récupérer les tables
        const tablesQuery = `
          SELECT 
            t.table_name,
            COALESCE(pg_catalog.obj_description(
              ('"' || t.table_schema || '"."' || t.table_name || '"')::regclass, 'pg_class'
            ), 'Aucune description') AS table_description
          FROM information_schema.tables t
          WHERE t.table_schema = 'public' 
            AND t.table_type = 'BASE TABLE'
          ORDER BY t.table_name;
        `;
        
        const tablesResult = await client.query(tablesQuery);
        const tables = [];
        
        for (const table of tablesResult.rows) {
          // Colonnes
          const columnsQuery = `
            SELECT 
              c.column_name,
              c.data_type,
              c.is_nullable,
              c.column_default,
              COALESCE(pg_catalog.col_description(
                ('"' || c.table_schema || '"."' || c.table_name || '"')::regclass,
                c.ordinal_position
              ), '') AS column_description
            FROM information_schema.columns c
            WHERE c.table_schema = 'public' 
              AND c.table_name = $1
            ORDER BY c.ordinal_position;
          `;
          const columnsResult = await client.query(columnsQuery, [table.table_name]);
          
          // Contraintes
          const constraintsQuery = `
            SELECT kcu.column_name, tc.constraint_type
            FROM information_schema.table_constraints tc
            JOIN information_schema.key_column_usage kcu 
              ON tc.constraint_name = kcu.constraint_name
            WHERE tc.table_schema = 'public' AND tc.table_name = $1;
          `;
          const constraintsResult = await client.query(constraintsQuery, [table.table_name]);
          const constraints = {};
          constraintsResult.rows.forEach(row => {
            if (!constraints[row.column_name]) constraints[row.column_name] = [];
            constraints[row.column_name].push(row.constraint_type);
          });
          
          // Nombre de lignes
          const countResult = await client.query(`SELECT COUNT(*) as count FROM "${table.table_name}"`);
          
          tables.push({
            name: table.table_name,
            description: table.table_description,
            rowCount: parseInt(countResult.rows[0].count),
            columns: columnsResult.rows.map(col => ({
              name: col.column_name,
              type: col.data_type,
              nullable: col.is_nullable === 'YES',
              default: col.column_default,
              description: col.column_description || null,
              constraints: constraints[col.column_name] || []
            }))
          });
        }
        
        // Afficher aussi dans les logs
        await showTablesWithDescription();
        
        res.status(200).json({
          success: true,
          message: `${tables.length} table(s) trouvée(s)`,
          data: {
            database: 'PostgreSQL',
            totalTables: tables.length,
            tables
          }
        });
        
      } finally {
        if (client) client.release();
      }
      
    } catch (error) {
      console.error('Erreur getPostgresTables:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ================= CONFIGURATION SESSION =================

  // ------------------- Récupérer la configuration de session -------------------
  async getSessionConfig(req, res) {
    try {
      const config = authService.getSessionConfig();

      res.status(200).json({
        success: true,
        message: 'Configuration de session actuelle',
        data: config
      });
    } catch (error) {
      console.error('Erreur getSessionConfig:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ------------------- Définir la durée de session -------------------
  async setSessionDuration(req, res) {
    try {
      const { hours } = req.query;

      if (!hours || isNaN(parseInt(hours))) {
        return res.status(400).json({
          success: false,
          message: 'Durée invalide. Doit être un nombre entier (heures).'
        });
      }

      const hoursValue = parseInt(hours);
      if (hoursValue < 1 || hoursValue > 720) {
        return res.status(400).json({
          success: false,
          message: 'La durée doit être entre 1 heure et 720 heures (30 jours)'
        });
      }

      const result = authService.setSessionDuration(hoursValue);

      res.status(200).json({
        success: true,
        message: `Durée de session mise à jour: ${result} heure(s)`,
        data: {
          sessionDurationHours: result,
          formatted: authService.formatDuration(result * 60)
        }
      });
    } catch (error) {
      console.error('Erreur setSessionDuration:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // ------------------- Définir la durée de blocage -------------------
  async setBlockDuration(req, res) {
    try {
      const { minutes } = req.query;

      if (!minutes || isNaN(parseInt(minutes))) {
        return res.status(400).json({
          success: false,
          message: 'Durée invalide. Doit être un nombre entier (minutes).'
        });
      }

      const minutesValue = parseInt(minutes);
      if (minutesValue < 1 || minutesValue > 1440) {
        return res.status(400).json({
          success: false,
          message: 'La durée doit être entre 1 minute et 1440 minutes (24 heures)'
        });
      }

      const result = authService.setBlockDuration(minutesValue);

      res.status(200).json({
        success: true,
        message: `Durée de blocage mise à jour: ${result} minute(s)`,
        data: {
          blockDurationMinutes: result,
          formatted: authService.formatDuration(result)
        }
      });
    } catch (error) {
      console.error('Erreur setBlockDuration:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }
}

module.exports = new AuthController();
