import 'dotenv/config';
import { createApp } from './app.js';
import { connectDb } from './lib/db.js';

const missing = ['MONGO_URI', 'PORT', 'ADMIN_PASSWORD'].filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Missing in backend/.env: ${missing.join(', ')}`);
  process.exit(1);
}

try {
  await connectDb(process.env.MONGO_URI);
} catch {
  console.error('Check your internet connection, then press Ctrl + C and run npm run dev again.');
  process.exit(1);
}

createApp().listen(process.env.PORT, () => {
  console.log(`Connected to MongoDB. API running on http://localhost:${process.env.PORT}`);
});
