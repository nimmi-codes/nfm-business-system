import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';

const missing = ['MONGO_URI', 'PORT', 'ADMIN_PASSWORD'].filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Missing in backend/.env: ${missing.join(', ')}`);
  process.exit(1);
}

try {
  // The records always live in the "nfm" database, whatever the link says.
  await mongoose.connect(process.env.MONGO_URI, { dbName: 'nfm' });
} catch (err) {
  console.error('Could not connect to MongoDB:', err.message);
  process.exit(1);
}

createApp().listen(process.env.PORT, () => {
  console.log(`Connected to MongoDB. API running on http://localhost:${process.env.PORT}`);
});
