const assert = require('assert');
const { createHash } = require('crypto');

const bcrypt = require('bcrypt');
const { validateEnv, buildResetLink } = require('../config/env');

async function run() {
  const envErrors = validateEnv();
  assert.strictEqual(envErrors.length, 0, 'Configuration d’environnement attendue sans erreur');

  const password = 'Password123!';
  const hashed = await bcrypt.hash(password, 10);
  const match = await bcrypt.compare(password, hashed);
  assert.strictEqual(match, true, 'Le hash bcrypt doit matcher avec le mot de passe');

  const link = buildResetLink('https://localhost:3000', 'token123');
  assert.ok(link.includes('/reset-password.html?token=token123'), 'Le lien de reset doit contenir le token');

  console.log('Tests auth: OK');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
