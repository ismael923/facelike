// database/migrate_v2.js
// Migration additive (safe a relancer plusieurs fois) :
//  - ajoute users.is_verified (badge de certification bleu)
//  - ajoute likes.reaction_type (reactions multiples : like, love, haha, wow, sad, angry)
//  - certifie automatiquement les comptes administrateurs existants
// Usage : npm run migrate

require('dotenv').config();
const mysql = require('mysql2/promise');

async function columnExists(connection, table, column) {
  const [rows] = await connection.query(
    `SELECT COUNT(*) AS total FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [process.env.DB_NAME || 'facelike', table, column]
  );
  return rows[0].total > 0;
}

async function migrate() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'facelike'
  });

  try {
    console.log('Migration FaceLike v2 (badges certifies + reactions)...');

    if (!(await columnExists(connection, 'users', 'is_verified'))) {
      await connection.query('ALTER TABLE users ADD COLUMN is_verified TINYINT(1) NOT NULL DEFAULT 0 AFTER is_admin');
      console.log('- Colonne users.is_verified ajoutee.');
    } else {
      console.log('- Colonne users.is_verified deja presente.');
    }

    if (!(await columnExists(connection, 'likes', 'reaction_type'))) {
      await connection.query("ALTER TABLE likes ADD COLUMN reaction_type VARCHAR(10) NOT NULL DEFAULT 'like'");
      console.log('- Colonne likes.reaction_type ajoutee.');
    } else {
      console.log('- Colonne likes.reaction_type deja presente.');
    }

    await connection.query('UPDATE users SET is_verified = 1 WHERE is_admin = 1');
    console.log('- Comptes administrateurs certifies automatiquement.');

    console.log('Migration terminee avec succes.');
  } catch (err) {
    console.error('Erreur lors de la migration :', err.message);
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

migrate();
