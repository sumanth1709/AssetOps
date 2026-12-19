require('dotenv').config();
const app = require('./app');
const { connectDatabase } = require('./config/database');

async function start() {
  if (
    !process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 32 ||
    process.env.JWT_SECRET.startsWith('replace_')
  )
    throw new Error(
      'JWT_SECRET must be a random secret of at least 32 characters',
    );
  await connectDatabase();
  app.listen(process.env.PORT || 5000, () => {
    console.log(
      `AssetOps backend listening on port ${process.env.PORT || 5000}`,
    );
  });
}

start().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
