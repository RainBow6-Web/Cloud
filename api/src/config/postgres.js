// config/postgres.js
const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5400,
  database: 'cloud',
  user: 'postgres',
  password: 'admin',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

// Créer la table users si elle n'existe pas
const initDatabase = async () => {
  let client;
  try {
    client = await pool.connect();
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        uid VARCHAR(255) UNIQUE NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        display_name VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        login_attempts INT DEFAULT 0,
        blocked_until TIMESTAMP NULL
      )
    `);

    console.log('✅ Table users créée ou déjà existante (avec login_attempts et blocked_until)');
    return true;
  } catch (error) {
    console.warn('⚠️ PostgreSQL non disponible:', error.message);
    return false;
  } finally {
    if (client) client.release();
  }
};

// Ne pas initialiser automatiquement - sera fait par auth.service si nécessaire
// initDatabase();

/**
 * Affiche toutes les tables avec leurs colonnes et descriptions
 */
const showTablesWithDescription = async () => {
  let client;
  try {
    client = await pool.connect();
    
    // Récupérer toutes les tables avec leurs descriptions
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
    
    console.log('\n' + '═'.repeat(80));
    console.log('📊 TABLES DE LA BASE DE DONNÉES');
    console.log('═'.repeat(80));
    
    if (tablesResult.rows.length === 0) {
      console.log('⚠️  Aucune table trouvée dans la base de données');
      return [];
    }
    
    for (const table of tablesResult.rows) {
      // Récupérer les colonnes de chaque table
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
      
      // Récupérer les contraintes (PK, FK, UNIQUE)
      const constraintsQuery = `
        SELECT 
          kcu.column_name,
          tc.constraint_type
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu 
          ON tc.constraint_name = kcu.constraint_name
        WHERE tc.table_schema = 'public' 
          AND tc.table_name = $1;
      `;
      
      const constraintsResult = await client.query(constraintsQuery, [table.table_name]);
      const constraints = {};
      constraintsResult.rows.forEach(row => {
        if (!constraints[row.column_name]) constraints[row.column_name] = [];
        constraints[row.column_name].push(row.constraint_type);
      });
      
      // Compter les lignes
      const countResult = await client.query(`SELECT COUNT(*) as count FROM "${table.table_name}"`);
      const rowCount = countResult.rows[0].count;
      
      // Afficher la table
      console.log('\n┌' + '─'.repeat(78) + '┐');
      console.log(`│ 📁 TABLE: ${table.table_name.toUpperCase().padEnd(66)} │`);
      console.log(`│    📝 ${table.table_description.substring(0, 68).padEnd(69)} │`);
      console.log(`│    📊 Nombre de lignes: ${rowCount.toString().padEnd(51)} │`);
      console.log('├' + '─'.repeat(78) + '┤');
      console.log(`│ ${'Colonne'.padEnd(20)} │ ${'Type'.padEnd(15)} │ ${'Null'.padEnd(6)} │ ${'Contraintes'.padEnd(25)} │`);
      console.log('├' + '─'.repeat(78) + '┤');
      
      columnsResult.rows.forEach(col => {
        const colConstraints = constraints[col.column_name] || [];
        const constraintStr = colConstraints.join(', ') || '-';
        const nullStr = col.is_nullable === 'YES' ? 'OUI' : 'NON';
        
        console.log(
          `│ ${col.column_name.padEnd(20)} │ ` +
          `${col.data_type.substring(0, 15).padEnd(15)} │ ` +
          `${nullStr.padEnd(6)} │ ` +
          `${constraintStr.substring(0, 25).padEnd(25)} │`
        );
        
        if (col.column_description) {
          console.log(`│   └─ 💬 ${col.column_description.substring(0, 65).padEnd(66)} │`);
        }
      });
      
      console.log('└' + '─'.repeat(78) + '┘');
    }
    
    console.log('\n' + '═'.repeat(80));
    console.log(`✅ Total: ${tablesResult.rows.length} table(s) trouvée(s)`);
    console.log('═'.repeat(80) + '\n');
    
    return tablesResult.rows;
    
  } catch (error) {
    console.error('❌ Erreur lors de la récupération des tables:', error.message);
    return [];
  } finally {
    if (client) client.release();
  }
};

module.exports = { pool, initDatabase, showTablesWithDescription };
