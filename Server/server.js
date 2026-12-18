require('dotenv').config();
const { connectDB } = require('./config/db');

function validateJwtSecret() {
  const secret = process.env.JWT_SECRET || '';
  const normalizedSecret = secret.trim().toLowerCase();
  const placeholders = ['your_jwt_secret', 'changeme', 'secret', 'devtrack_secret'];
  const isWeak =
    normalizedSecret.length < 32 ||
    placeholders.some((placeholder) => normalizedSecret.includes(placeholder));

  if (!isWeak) {
    return;
  }

  const message =
    'JWT_SECRET must be at least 32 characters and must not be a placeholder value.';
  if (process.env.NODE_ENV === 'production') {
    throw new Error(message);
  }

  console.warn(`Security warning: ${message}`);
}

async function main() {
  validateJwtSecret();
  await connectDB();
  const port = process.env.PORT || 5000;
  const app = require('./app');
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});