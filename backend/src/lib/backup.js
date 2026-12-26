import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import mongoose from 'mongoose';

// Extended JSON keeps ids and dates exactly as they are in the database.
const { EJSON } = mongoose.mongo.BSON;

export async function backup(db, folder) {
  await mkdir(folder, { recursive: true });
  const counts = {};
  for (const { name } of await db.listCollections().toArray()) {
    const docs = await db.collection(name).find().toArray();
    await writeFile(join(folder, `${name}.json`), EJSON.stringify(docs, null, 2, { relaxed: false }));
    counts[name] = docs.length;
  }
  return counts;
}

// Puts the database back to how it was in the backup folder.
export async function restore(db, folder) {
  const files = (await readdir(folder)).filter((f) => f.endsWith('.json'));
  if (!files.length) throw new Error('No backup files in that folder');
  // Read everything first, so a broken file stops us before anything is changed.
  const data = [];
  for (const file of files) {
    data.push([file.slice(0, -5), EJSON.parse(await readFile(join(folder, file), 'utf8'), { relaxed: false })]);
  }
  for (const { name } of await db.listCollections().toArray()) {
    await db.collection(name).deleteMany({});
  }
  const counts = {};
  for (const [name, docs] of data) {
    if (docs.length) await db.collection(name).insertMany(docs);
    counts[name] = docs.length;
  }
  return counts;
}
