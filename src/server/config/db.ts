import mongoose from "mongoose";
import { env } from "./env";

interface MongooseCache {
  promise: Promise<typeof mongoose> | null;
  listenersAttached?: boolean;
}

// Re-use one connection across hot reloads (dev) and warm serverless invocations.
const globalCache = globalThis as typeof globalThis & { _mongooseCache?: MongooseCache };
const cache: MongooseCache = (globalCache._mongooseCache ??= { promise: null });

if (!cache.listenersAttached) {
  cache.listenersAttached = true;
  mongoose.connection.on("disconnected", () => {
    cache.promise = null;
  });
  mongoose.connection.on("error", () => {
    cache.promise = null;
  });
}

const connectDB = async (): Promise<typeof mongoose> => {
  const state = mongoose.connection.readyState;
  if (state === 1) return mongoose;

  // Clear stale resolved promise if Mongoose disconnected after a previous connect.
  if (state === 0 || state === 3) {
    cache.promise = null;
  }

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(env.MONGODB_URI, {
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
        socketTimeoutMS: 45000,
        maxPoolSize: 10,
      })
      .catch((error) => {
        cache.promise = null; // allow a retry on the next request
        console.error("❌ MongoDB Connection Failed:", error);
        throw error;
      });
  }
  return cache.promise;
};

export { connectDB };
export default connectDB;
