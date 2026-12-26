import 'dotenv/config';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import mongoose from 'mongoose';
import { restore } from '../src/lib/backup.js';
import { connectDb } from '../src/lib/db.js';

const folder = process.argv[2];
if (!folder) {
  console.error('Give the backup folder, for example: npm run restore -- backups/2026-12-26_10-00-00');
  process.exit(1);
}

const ask = createInterface({ input: process.stdin, output: process.stdout });
const answer = await ask.question('This replaces everything in the database with the backup. Type yes to go on: ');
ask.close();
if (answer.trim().toLowerCase() !== 'yes') process.exit(0);

const db = await connectDb(process.env.MONGO_URI);
console.log('Restored:', await restore(db, resolve(folder)));
await mongoose.disconnect();
