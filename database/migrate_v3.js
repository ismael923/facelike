// database/migrate_v3.js
// Migration additive (sans danger a relancer plusieurs fois) :
//  - ajoute users.reset_token et users.reset_token_expires (mot de passe oublie)

require('dotenv').config();
const mysql = require('mysql2/promise');

const DB_NAME = process.env.DB_NAME || 'facelike';

async function columnExists(connection, table, column) {
  const [rows] = await connection.query(
    `SELECT COUNT(*) AS total FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [DB_NAME, table, column]
  );
  return rows[0].total > 0;
}

async function migrate() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: DB_NAME
  });

  try {
    console.log('Migration FaceLike v3 (mot de passe oublie)...');

    if (!(await columnExists(connection, 'users', 'reset_token'))) {
      await connection.query('ALTER TABLE users ADD COLUMN reset_token VARCHAR(255) DEFAULT NULL');
      console.log('- Colonne users.reset_token ajoutee.');
    } else {
      console.log('- Colonne users.reset_token deja presente.');
    }

    if (!(await columnExists(connection, 'users', 'reset_token_expires'))) {
      await connection.query('ALTER TABLE users ADD COLUMN reset_token_expires DATETIME DEFAULT NULL');
      console.log('- Colonne users.reset_token_expires ajoutee.');
    } else {
      console.log('- Colonne users.reset_token_expires deja presente.');
    }

    console.log('Migration terminee avec succes.');
  } catch (err) {
    console.error('Erreur de migration :', err.message);
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

migrate();
