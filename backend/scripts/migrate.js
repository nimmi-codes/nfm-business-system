import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDb } from '../src/lib/db.js';
import { migrateJobs } from '../src/lib/migrate.js';

await connectDb(process.env.MONGO_URI);
const { moved } = await migrateJobs();
console.log(moved ? `Moved ${moved} old job(s) to the new road.` : 'Nothing to move. All tasks already have a road.');
await mongoose.disconnect();
