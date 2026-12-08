import mongoose from 'mongoose';

const STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

export async function connectDB() {
  const uri = process.env.DB_CONN_STRING;
  if (!uri) {
    throw new Error('DB_CONN_STRING is not set. Add it to MOFIE_BackEnd/.env');
  }

  // The Atlas connection string doesn't name a database, so pick one here.
  const dbName = process.env.DB_NAME || 'mofie';

  mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));
  mongoose.connection.on('reconnected', () => console.log('MongoDB reconnected'));

  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 10000 });
  console.log(`MongoDB connected (database: ${dbName})`);
}

export function dbStatus() {
  return STATES[mongoose.connection.readyState] ?? 'unknown';
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
