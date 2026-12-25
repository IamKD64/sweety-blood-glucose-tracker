
import 'dotenv/config';
import app from './app.js';

const PORT = process.env.PORT || 5000;

if (!process.env.DATABASE_URL || !process.env.JWT_SECRET) {
  console.error('Missing DATABASE_URL or JWT_SECRET in .env');
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`Sweety API running at http://localhost:${PORT}`);
});
