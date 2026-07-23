// database/init.js
// Execute le fichier schema.sql sur le serveur MySQL configure dans .env
// Usage : npm run initdb

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function init() {
  const sqlPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });

  try {
    console.log('Initialisation de la base de donnees FaceLike...');
    await connection.query(sql);
    console.log('Base de donnees initialisee avec succes.');
    console.log('Compte admin par defaut -> email: admin@facelike.com / mot de passe: Admin@123');
  } catch (err) {
    console.error('Erreur lors de l\'initialisation :', err.message);
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

init();
