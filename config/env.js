const fs = require('fs');
const path = require('path');

function loadEnvFile() {
  const envPath = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) {
    return [];
  }

  const content = fs.readFileSync(envPath, 'utf8');
  return content
    .split(/\r?\n/)
    .filter(Boolean)
    .filter((line) => !line.startsWith('#'));
}

function validateEnv() {
  const required = ['SESSION_SECRET', 'DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
  const errors = [];

  const values = { ...process.env };

  const envFileLines = loadEnvFile();
  for (const line of envFileLines) {
    const [key, ...rest] = line.split('=');
    if (key && rest.length) {
      values[key.trim()] = rest.join('=').trim();
    }
  }

  for (const key of required) {
    if (!values[key] || values[key].trim() === '') {
      errors.push(`${key} est manquant dans l’environnement`);
    }
  }

  return errors;
}

function buildResetLink(baseUrl, token) {
  const normalizedBaseUrl = baseUrl.replace(/\/$/, '');
  return `${normalizedBaseUrl}/reset-password.html?token=${encodeURIComponent(token)}`;
}

module.exports = { validateEnv, buildResetLink };
