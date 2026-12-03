import mongoose from "mongoose";
import { env } from "./env";

interface MongooseCache {
  promise: Promise<typeof mongoose> | null;
}

// Re-use one connection across hot reloads (dev) and warm serverless invocations.
const globalCache = globalThis as typeof globalThis & { _mongooseCache?: MongooseCache };
const cache: MongooseCache = (globalCache._mongooseCache ??= { promise: null });

const connectDB = async (): Promise<typeof mongoose> => {
  if (mongoose.connection.readyState === 1) return mongoose;

  if (!cache.promise) {
    cache.promise = mongoose.connect(env.MONGODB_URI).catch((error) => {
      cache.promise = null; // allow a retry on the next request
      console.error("❌ MongoDB Connection Failed:", error);
      throw error;
    });
  }
  return cache.promise;
};

export { connectDB };
export default connectDB;
