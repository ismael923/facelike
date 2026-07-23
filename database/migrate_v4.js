// database/migrate_v4.js
// Migration additive (sans danger a relancer plusieurs fois) :
//  - cree les tables friend_groups et friend_group_members (listes d'amis personnalisees)

require('dotenv').config();
const mysql = require('mysql2/promise');

const DB_NAME = process.env.DB_NAME || 'facelike';

async function tableExists(connection, table) {
  const [rows] = await connection.query(
    `SELECT COUNT(*) AS total FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?`,
    [DB_NAME, table]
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
    console.log('Migration FaceLike v4 (groupes d\'amis)...');

    if (!(await tableExists(connection, 'friend_groups'))) {
      await connection.query(`
        CREATE TABLE friend_groups (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT NOT NULL,
          name VARCHAR(60) NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB
      `);
      console.log('- Table friend_groups creee.');
    } else {
      console.log('- Table friend_groups deja presente.');
    }

    if (!(await tableExists(connection, 'friend_group_members'))) {
      await connection.query(`
        CREATE TABLE friend_group_members (
          id INT AUTO_INCREMENT PRIMARY KEY,
          group_id INT NOT NULL,
          friend_id INT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY unique_member (group_id, friend_id),
          FOREIGN KEY (group_id) REFERENCES friend_groups(id) ON DELETE CASCADE,
          FOREIGN KEY (friend_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB
      `);
      console.log('- Table friend_group_members creee.');
    } else {
      console.log('- Table friend_group_members deja presente.');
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
