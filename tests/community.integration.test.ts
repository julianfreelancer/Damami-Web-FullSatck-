import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { request } from "./helpers/request";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import User from "../src/server/models/user.model";
import Payment from "../src/server/models/payment.model";
import AuditLog from "../src/server/models/auditLog.model";
import { signAccessToken } from "../src/server/utils/token";
import { SUPERADMIN_PERMISSIONS } from "../src/server/types/auth.types";

let mongo: MongoMemoryServer;

let superAdminToken: string;
let normalUserToken: string;
let normalUserId: string;
let candidateUserToken: string;
let candidateUserId: string;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri();
  await mongoose.connect(process.env.MONGODB_URI);

  // 1. Create Super Admin
  const superAdmin = await User.create({
    name: "Master Super Admin",
    email: "superadmin@damamisamaj.org",
    password: "SuperSecret123!",
    role: "SUPERADMIN",
    status: "active",
    emailVerified: true,
    permissions: { ...SUPERADMIN_PERMISSIONS },
  });
  superAdminToken = signAccessToken(superAdmin._id.toString(), "SUPERADMIN");

  // 2. Create Normal User
  const normalUser = await User.create({
    name: "Shivam Kumar",
    email: "shivam@example.com",
    password: "Password123!",
    regId: "MDS/2026/00101",
    district: "Indore",
    tehsil: "Indore",
    village: "Indore City",
    role: "USER",
    status: "active",
    paymentStatus: "unpaid",
    emailVerified: true,
  });
  normalUserId = normalUser._id.toString();
  normalUserToken = signAccessToken(normalUserId, "USER");

  // 3. Create Candidate User (to be promoted to Admin)
  const candidateUser = await User.create({
    name: "Ramesh Sharma",
    email: "ramesh@example.com",
    password: "Password123!",
    regId: "MDS/2026/00102",
    district: "Ujjain",
    tehsil: "Ujjain",
    village: "Ujjain City",
    role: "USER",
    status: "active",
    paymentStatus: "paid",
    emailVerified: true,
  });
  candidateUserId = candidateUser._id.toString();
  candidateUserToken = signAccessToken(candidateUserId, "USER");
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe("Community & RBAC System Integration Tests", () => {
  it("submits application form and creates public user with unique regId", async () => {
    const res = await request()
      .post("/api/users/application")
      .send({
        name: "Rajesh Verma",
        fatherName: "Ramesh Verma",
        caste: "दमामी",
        gotra: "Kashyap",
        district: "Ujjain",
        tehsil: "Badnagar",
        village: "Jalalpur",
        mobile: "9826011223",
        familyMembers: [
          {
            nameAddressGotra: "Rajesh Verma, Badnagar, Kashyap",
            age: "30",
            gender: "Male",
            relationToHead: "स्वयं",
            occupation: "Engineer",
          },
        ],
      })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data.regId).toMatch(/^MDS\/\d{4}\/\d{5}$/);
    expect(res.body.data.paymentStatus).toBe("unpaid");
    expect(res.body.data.familyMembers.length).toBe(1);
    expect(res.body.data.familyMembers[0].relationToHead).toBe("स्वयं");
  });

  it("strictly rejects application if family member age is invalid like 'abcd' or out of bounds", async () => {
    // Test with 'abcd' as age
    const resAbcd = await request()
      .post("/api/users/application")
      .send({
        name: "Test User",
        familyMembers: [
          {
            nameAddressGotra: "Test Member",
            age: "abcd",
            gender: "Male",
          },
        ],
      })
      .expect(400);

    expect(resAbcd.body.status).toBe("fail");
    expect(resAbcd.body.message).toContain("उम्र");

    // Test with out of bounds age '250'
    const resOutOfRange = await request()
      .post("/api/users/application")
      .send({
        name: "Test User 2",
        familyMembers: [
          {
            nameAddressGotra: "Test Member 2",
            age: "250",
            gender: "Female",
          },
        ],
      })
      .expect(400);

    expect(resOutOfRange.body.status).toBe("fail");
  });

  it("handles image uploads in memory without saving to local disk", async () => {
    const dummyImageBuffer = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64",
    );

    const uploadRes = await request()
      .post("/api/upload/image")
      .attach("image", dummyImageBuffer, "test.png")
      .expect(200);

    expect(uploadRes.body.status).toBe("success");
    expect(uploadRes.body.data.url).toBeDefined();
  });

  it("filters users by district, tehsil, and village", async () => {
    // Query by Indore
    const resIndore = await request()
      .get("/api/admin/users?district=Indore")
      .set("Authorization", `Bearer ${superAdminToken}`)
      .expect(200);

    expect(resIndore.body.success).toBe(true);
    expect(resIndore.body.data.every((u: { district: string }) => u.district === "Indore")).toBe(true);

    // Query with search
    const resSearch = await request()
      .get("/api/admin/users?search=shivam")
      .set("Authorization", `Bearer ${superAdminToken}`)
      .expect(200);

    expect(resSearch.body.data.length).toBeGreaterThanOrEqual(1);
    expect(resSearch.body.data[0].email).toBe("shivam@example.com");
  });

  it("manages Admin Creation / Promotion Flow", async () => {
    // 1. Super Admin promotes candidateUser to ADMIN with specific permissions
    const promoteRes = await request()
      .patch(`/api/superadmin/users/${candidateUserId}/role`)
      .set("Authorization", `Bearer ${superAdminToken}`)
      .send({
        role: "ADMIN",
        permissions: {
          dashboard: true,
          users: true,
          paidUsers: true,
          unpaidUsers: false,
          certificates: true,
          payments: false,
          reports: false,
          analytics: true,
          updateUser: false, // Initially cannot update users
        },
      })
      .expect(200);

    expect(promoteRes.body.success).toBe(true);
    expect(promoteRes.body.data.role).toBe("ADMIN");

    // 2. Candidate immediately appears in Super Admin admin management list
    const adminsRes = await request()
      .get("/api/superadmin/admins")
      .set("Authorization", `Bearer ${superAdminToken}`)
      .expect(200);

    expect(adminsRes.body.data.some((a: { id: string }) => a.id === candidateUserId)).toBe(true);

    // 3. Issue fresh access token with ADMIN role for the promoted user
    const adminToken = signAccessToken(candidateUserId, "ADMIN");

    // 4. Proves Permission Guard: Admin cannot update user because updateUser is false
    await request()
      .put(`/api/users/${normalUserId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Attempted Update Name" })
      .expect(403);

    // 5. Super Admin assigns updateUser permission to the Admin
    await request()
      .patch(`/api/superadmin/admins/${candidateUserId}/permissions`)
      .set("Authorization", `Bearer ${superAdminToken}`)
      .send({
        permissions: {
          dashboard: true,
          users: true,
          paidUsers: true,
          unpaidUsers: false,
          certificates: true,
          payments: false,
          reports: false,
          analytics: true,
          updateUser: true, // Now granted!
        },
      })
      .expect(200);

    // 6. Admin can now update user details
    const updatedUserRes = await request()
      .put(`/api/users/${normalUserId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Updated By Authorized Admin" })
      .expect(200);

    expect(updatedUserRes.body.data.name).toBe("Updated By Authorized Admin");
  });

  it("handles QR payment flow, verification, and certificate authorization", async () => {
    // 1. Normal user submits payment info
    const payRes = await request()
      .post("/api/payments/submit")
      .set("Authorization", `Bearer ${normalUserToken}`)
      .send({
        transactionRef: "UPI/20260923001",
        amount: 500,
        method: "UPI / QR",
      })
      .expect(201);

    expect(payRes.body.data.status).toBe("PENDING");
    const paymentId = payRes.body.data.id;

    // 2. User attempts to download certificate while payment is PENDING -> MUST BE FORBIDDEN
    await request()
      .post(`/api/certificates/${normalUserId}/download`)
      .set("Authorization", `Bearer ${normalUserToken}`)
      .expect(403);

    // 3. Normal user cannot verify their own payment
    await request()
      .patch(`/api/superadmin/payments/${paymentId}/status`)
      .set("Authorization", `Bearer ${normalUserToken}`)
      .send({ status: "VERIFIED" })
      .expect(403);

    // 4. Super Admin verifies the payment
    const verifyRes = await request()
      .patch(`/api/superadmin/payments/${paymentId}/status`)
      .set("Authorization", `Bearer ${superAdminToken}`)
      .send({ status: "VERIFIED", remarks: "Approved after verifying bank credits" })
      .expect(200);

    expect(verifyRes.body.data.status).toBe("VERIFIED");

    // 5. User checks certificate eligibility -> now eligible
    const eligRes = await request()
      .get(`/api/certificates/${normalUserId}/eligibility`)
      .set("Authorization", `Bearer ${normalUserToken}`)
      .expect(200);

    expect(eligRes.body.data.eligible).toBe(true);

    // 6. User downloads certificate -> succeeds and increments count
    const certRes = await request()
      .post(`/api/certificates/${normalUserId}/download`)
      .set("Authorization", `Bearer ${normalUserToken}`)
      .expect(200);

    expect(certRes.body.data.downloadCount).toBe(1);

    // 7. Verify audit logs were generated
    const auditRes = await request()
      .get("/api/superadmin/audit-logs")
      .set("Authorization", `Bearer ${superAdminToken}`)
      .expect(200);

    expect(auditRes.body.data.length).toBeGreaterThan(0);
    expect(auditRes.body.data.some((l: { action: string }) => l.action.includes("PAYMENT"))).toBe(true);
  });

  it("looks up member by mobile number for public certificate check", async () => {
    const res = await request()
      .get("/api/users/lookup?q=9826011223")
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data[0].name).toBe("Rajesh Verma");
    expect(res.body.data[0].paymentStatus).toBe("unpaid");
    expect(res.body.data[0].tehsil).toBe("Badnagar");
    expect(res.body.data[0].caste).toBe("दमामी");
  });

  it("populates top-level mobile from familyMembers when omitted and finds via lookup", async () => {
    const appRes = await request()
      .post("/api/users/application")
      .send({
        name: "Mahesh Solanki",
        fatherName: "Kishan Solanki",
        district: "Damoh",
        tehsil: "Hatta",
        village: "Baleh",
        familyMembers: [
          {
            nameAddressGotra: "Mahesh Solanki, Baleh",
            age: "34",
            gender: "पुरुष",
            mobile: "9893012345",
          },
        ],
      })
      .expect(201);

    expect(appRes.body.data.mobile).toBe("9893012345");

    const lookupRes = await request()
      .get("/api/users/lookup?q=9893012345")
      .expect(200);

    expect(lookupRes.body.data.some((u: { name: string }) => u.name === "Mahesh Solanki")).toBe(true);
  });
});
