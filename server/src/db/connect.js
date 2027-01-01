import mongoose from 'mongoose';
import { env } from '../config/env.js';

let memoryServer = null;

export async function connectDB() {
  mongoose.set('strictQuery', true);

  let uri = env.MONGODB_URI;

  if (env.USE_IN_MEMORY_DB && !env.IS_PROD) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('nexora_cafe');
    console.warn('[DB] Running with in-memory MongoDB for local development (data resets on restart).');
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
    maxPoolSize: 20,
  });

  console.log(`[DB] Connected to MongoDB: ${mongoose.connection.name}`);
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
