import mongoose from 'mongoose';

const TRIES = 5;

// Connects to the "nfm" database. The internet can drop for a moment, so it tries a few times.
export async function connectDb(uri) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      // The records always live in the "nfm" database, whatever the link says.
      await mongoose.connect(uri, { dbName: 'nfm' });
      return mongoose.connection.db;
    } catch (err) {
      console.error(`Could not connect to MongoDB (try ${attempt} of ${TRIES}):`, err.message);
      if (attempt === TRIES) throw err;
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }
}
