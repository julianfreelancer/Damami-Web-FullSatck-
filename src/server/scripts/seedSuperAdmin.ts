import dotenv from "dotenv";
import mongoose from "mongoose";
import { env } from "../config/env";
import User from "../models/user.model";
import { SUPERADMIN_PERMISSIONS } from "../types/auth.types";

// tsx runs outside Next.js, so load the same env files Next would.
dotenv.config({ path: ".env.local" });
dotenv.config();

export const seedSuperAdmin = async () => {
  const email =
    process.env.SUPER_ADMIN_EMAIL ||
    env.SUPER_ADMIN_EMAIL ||
    "superadmin@damamisamaj.org";
  const password =
    process.env.SUPER_ADMIN_PASSWORD ||
    env.SUPER_ADMIN_PASSWORD ||
    "SuperAdmin@123456";

  if (!email || !password) {
    throw new Error(
      "SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD must be configured.",
    );
  }

  console.log(`Connecting to MongoDB for Super Admin seeding...`);
  await mongoose.connect(env.MONGODB_URI);

  try {
    const existingUser = await User.findOne({ email: email.toLowerCase() });

    if (existingUser) {
      existingUser.role = "SUPERADMIN";
      existingUser.status = "active";
      existingUser.emailVerified = true;
      existingUser.permissions = { ...SUPERADMIN_PERMISSIONS };
      if (password) {
        existingUser.password = password;
      }
      await existingUser.save();
      console.log(
        `✓ Super Admin account verified & updated: ${email} (Role: SUPERADMIN)`,
      );
    } else {
      await User.create({
        name: "Super Admin",
        email: email.toLowerCase(),
        password,
        role: "SUPERADMIN",
        status: "active",
        emailVerified: true,
        permissions: { ...SUPERADMIN_PERMISSIONS },
      });
      console.log(
        `✓ Super Admin successfully seeded: ${email} (Role: SUPERADMIN)`,
      );
    }
  } finally {
    await mongoose.disconnect();
  }
};

if (process.argv[1]?.endsWith("seedSuperAdmin.ts")) {
  seedSuperAdmin()
    .then(() => {
      console.log("Seeding completed successfully.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seeding error:", err);
      process.exit(1);
    });
}
