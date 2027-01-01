import { createApp } from '../server/src/app.js';
import { connectDB } from '../server/src/db/connect.js';
import { ensureSeedData } from '../server/src/services/seed.js';

let appInstance = null;
let readyPromise = null;

async function ensureReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      await connectDB();
      await ensureSeedData();
      appInstance = createApp();
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  await readyPromise;
}

export default async function handler(req, res) {
  await ensureReady();
  return appInstance(req, res);
}
