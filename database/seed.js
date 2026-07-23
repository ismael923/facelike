// database/seed.js
// Script de peuplement pour développement local
// Insère des utilisateurs, amitiés, posts, commentaires, likes, groupes

const { pool } = require('../config/db');
const bcrypt = require('bcrypt');

async function run() {
  const conn = await pool.getConnection();
  try {
    console.log('Starting seed...');

    // Users
    const users = [
      { fullname: 'Alice Dupont', email: 'alice@example.com', password: 'Password1!' },
      { fullname: 'Bob Martin', email: 'bob@example.com', password: 'Password1!' },
      { fullname: 'Charlie Ngo', email: 'charlie@example.com', password: 'Password1!' },
      { fullname: 'Dave K', email: 'dave@example.com', password: 'Password1!' }
    ];

    for (const u of users) {
      const hash = await bcrypt.hash(u.password, 10);
      await conn.query(
        `INSERT INTO users (fullname, email, password, profile_picture)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE fullname = VALUES(fullname)`,
        [u.fullname, u.email, hash, '/images/default-avatar.png']
      );
    }

    // Fetch inserted users
    const [rows] = await conn.query('SELECT id, email FROM users WHERE email IN (?, ?, ?, ?)', users.map(u=>u.email));
    const idByEmail = {};
    rows.forEach(r => { idByEmail[r.email] = r.id; });

    // Friendships: Alice <-> Bob, Bob <-> Charlie
    const alice = idByEmail['alice@example.com'];
    const bob = idByEmail['bob@example.com'];
    const charlie = idByEmail['charlie@example.com'];
    const dave = idByEmail['dave@example.com'];

    if (alice && bob) {
      await conn.query(`INSERT IGNORE INTO friends (user_id, friend_id, status) VALUES (?, ?, 'accepted')`, [alice, bob]);
      await conn.query(`INSERT IGNORE INTO friends (user_id, friend_id, status) VALUES (?, ?, 'accepted')`, [bob, alice]);
    }
    if (bob && charlie) {
      await conn.query(`INSERT IGNORE INTO friends (user_id, friend_id, status) VALUES (?, ?, 'accepted')`, [bob, charlie]);
      await conn.query(`INSERT IGNORE INTO friends (user_id, friend_id, status) VALUES (?, ?, 'accepted')`, [charlie, bob]);
    }

    // Posts
    const now = new Date();
    const posts = [
      { user_id: alice, content: 'Salut tout le monde ! Voici ma premiere publication.' },
      { user_id: bob, content: 'Petit test de FaceLike, coucou.' },
      { user_id: charlie, content: 'Hier sortie au parc, super journee.' }
    ];
    for (const p of posts) {
      await conn.query(`INSERT INTO posts (user_id, content) VALUES (?, ?)`, [p.user_id, p.content]);
    }

    // Get posts ids
    const [postsRows] = await conn.query('SELECT id, user_id FROM posts ORDER BY id DESC LIMIT 10');
    const postIds = postsRows.map(r => r.id);

    // Comments
    if (postIds.length) {
      await conn.query(`INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)`, [postIds[0], bob, 'Sympa !']);
      await conn.query(`INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)`, [postIds[1] || postIds[0], alice, 'Merci pour le partage.']);
    }

    // Likes (reactions)
    if (postIds.length) {
      await conn.query(`INSERT INTO likes (post_id, user_id, reaction_type) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE reaction_type = VALUES(reaction_type)`, [postIds[0], bob, 'love']);
      await conn.query(`INSERT INTO likes (post_id, user_id, reaction_type) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE reaction_type = VALUES(reaction_type)`, [postIds[0], charlie, 'haha']);
    }

    // Friend groups
    const [gRes] = await conn.query(`INSERT INTO friend_groups (user_id, name) VALUES (?, ?)`, [alice, 'Mes proches']);
    const groupId = gRes.insertId;
    if (groupId) {
      await conn.query(`INSERT IGNORE INTO friend_group_members (group_id, friend_id) VALUES (?, ?)`, [groupId, bob]);
      await conn.query(`INSERT IGNORE INTO friend_group_members (group_id, friend_id) VALUES (?, ?)`, [groupId, charlie]);
    }

    console.log('Seed completed successfully.');
  } catch (err) {
    console.error('Seed error:', err);
  } finally {
    conn.release();
    process.exit(0);
  }
}

run();
