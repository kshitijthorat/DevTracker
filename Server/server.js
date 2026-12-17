require('dotenv').config();
const { connectDB } = require('./config/db');

async function main() {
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