import mongoose from "mongoose";

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export class DatabaseConfigError extends Error {
  constructor(message = "Database connection URL (MONGODB_URL) is not configured.") {
    super(message);
    this.name = "DatabaseConfigError";
  }
}

export const connectDataBase = async () => {
  const MONGODB_URL = process.env.MONGODB_URL;
  if (!MONGODB_URL) {
    throw new DatabaseConfigError();
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGODB_URL, {
        dbName: "rentcar",
        bufferCommands: false,
        serverSelectionTimeoutMS: 8000,
      })
      .then(() => mongoose.connection);
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (e) {
    cached.promise = null;
    throw e;
  }
};
