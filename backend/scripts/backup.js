import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { backup } from '../src/lib/backup.js';
import { connectDb } from '../src/lib/db.js';

const stamp = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Colombo', dateStyle: 'short', timeStyle: 'medium' })
  .format(new Date())
  .replace(' ', '_')
  .replaceAll(':', '-');
const folder = fileURLToPath(new URL(`../backups/${stamp}`, import.meta.url));

const db = await connectDb(process.env.MONGO_URI);
console.log('Saved:', await backup(db, folder));
console.log(`Backup folder: ${folder}`);
await mongoose.disconnect();
