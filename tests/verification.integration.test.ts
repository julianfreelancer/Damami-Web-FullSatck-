import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { request } from "./helpers/request";
import User from "../src/server/models/user.model";
import { signAccessToken } from "../src/server/utils/token";
import { SUPERADMIN_PERMISSIONS } from "../src/server/types/auth.types";

let mongo: MongoMemoryServer;
let superAdminToken: string;
let tehsilMhowToken: string;
let districtIndoreToken: string;
let mhowApplicantId: string;
let depalpurApplicantId: string;
let ujjainApplicantId: string;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri();
  await mongoose.connect(process.env.MONGODB_URI);

  const superAdmin = await User.create({
    name: "Root Super Admin",
    email: "root-sa@damamisamaj.org",
    password: "SuperPassword@123",
    role: "SUPERADMIN",
    status: "active",
    emailVerified: true,
    permissions: { ...SUPERADMIN_PERMISSIONS },
  });
  superAdminToken = signAccessToken(superAdmin._id.toString(), "SUPERADMIN");
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe("Tehsil & District Admin Area Scoping + 3-Tier Verification", () => {
  it("allows Super Admin to create Tehsil Admin and District Admin with assigned areas", async () => {
    const tehsilRes = await request()
      .post("/api/superadmin/admins")
      .set("Authorization", `Bearer ${superAdminToken}`)
      .send({
        name: "Mhow Tehsil Admin",
        email: "mhow.tehsil@damamisamaj.org",
        mobile: "9811111111",
        password: "AdminPassword@123",
        role: "TEHSIL_ADMIN",
        assignedDistrict: "Indore",
        assignedTehsil: "Mhow",
      })
      .expect(201);

    expect(tehsilRes.body.data.role).toBe("TEHSIL_ADMIN");
    expect(tehsilRes.body.data.assignedDistrict).toBe("Indore");
    expect(tehsilRes.body.data.assignedTehsil).toBe("Mhow");

    const districtRes = await request()
      .post("/api/superadmin/admins")
      .set("Authorization", `Bearer ${superAdminToken}`)
      .send({
        name: "Indore District Admin",
        email: "indore.district@damamisamaj.org",
        mobile: "9822222222",
        password: "AdminPassword@123",
        role: "DISTRICT_ADMIN",
        assignedDistrict: "Indore",
      })
      .expect(201);

    expect(districtRes.body.data.role).toBe("DISTRICT_ADMIN");
    expect(districtRes.body.data.assignedDistrict).toBe("Indore");

    tehsilMhowToken = signAccessToken(tehsilRes.body.data.id, "TEHSIL_ADMIN");
    districtIndoreToken = signAccessToken(districtRes.body.data.id, "DISTRICT_ADMIN");
  });

  it("initializes submitted applications at TEHSIL_PENDING and enforces strict area scoping", async () => {
    const submitApp = async (payload: {
      name: string;
      district: string;
      tehsil: string;
      village: string;
      mobile: string;
    }) => {
      const res = await request()
        .post("/api/users/application")
        .send({
          ...payload,
          fatherName: "Shri Test Father",
          gotra: "Chouhan",
          familyMembers: [
            {
              nameAddressGotra: `${payload.name}, ${payload.village}`,
              age: "30",
              gender: "पुरुष",
              mobile: payload.mobile,
            },
          ],
        })
        .expect(201);
      return res.body.data;
    };

    const mhowUser = await submitApp({
      name: "Mhow Applicant",
      district: "Indore",
      tehsil: "Mhow",
      village: "Gavli Palasia",
      mobile: "9833333333",
    });
    mhowApplicantId = mhowUser.id;
    expect(mhowUser.verificationStage).toBe("TEHSIL_PENDING");

    const depalpurUser = await submitApp({
      name: "Depalpur Applicant",
      district: "Indore",
      tehsil: "Depalpur",
      village: "Gautampura",
      mobile: "9844444444",
    });
    depalpurApplicantId = depalpurUser.id;

    const ujjainUser = await submitApp({
      name: "Ujjain Applicant",
      district: "Ujjain",
      tehsil: "Badnagar",
      village: "Jalalpur",
      mobile: "9855555555",
    });
    ujjainApplicantId = ujjainUser.id;

    // Tehsil Admin (Indore / Mhow) sees ONLY Mhow Applicant
    const tehsilList = await request()
      .get("/api/admin/users")
      .set("Authorization", `Bearer ${tehsilMhowToken}`)
      .expect(200);

    expect(tehsilList.body.data.map((u: { id: string }) => u.id)).toEqual([mhowApplicantId]);

    // Tehsil Admin cannot access Depalpur or Ujjain users directly
    await request()
      .get(`/api/users/${depalpurApplicantId}`)
      .set("Authorization", `Bearer ${tehsilMhowToken}`)
      .expect(403);

    // District Admin (Indore) sees both Indore applicants, NOT Ujjain
    const districtList = await request()
      .get("/api/admin/users")
      .set("Authorization", `Bearer ${districtIndoreToken}`)
      .expect(200);

    const districtIds = districtList.body.data.map((u: { id: string }) => u.id);
    expect(districtIds).toContain(mhowApplicantId);
    expect(districtIds).toContain(depalpurApplicantId);
    expect(districtIds).not.toContain(ujjainApplicantId);

    await request()
      .get(`/api/users/${ujjainApplicantId}`)
      .set("Authorization", `Bearer ${districtIndoreToken}`)
      .expect(403);
  });

  it("enforces sequential verification (Tehsil -> District -> Super Admin) and exposes status by mobile", async () => {
    // District Admin cannot verify before Tehsil Admin
    await request()
      .patch(`/api/admin/users/${mhowApplicantId}/verify`)
      .set("Authorization", `Bearer ${districtIndoreToken}`)
      .send({ action: "VERIFY", remarks: "Trying early" })
      .expect(400);

    // Super Admin cannot verify before Tehsil & District Admins
    await request()
      .patch(`/api/superadmin/users/${mhowApplicantId}/verify`)
      .set("Authorization", `Bearer ${superAdminToken}`)
      .send({ action: "VERIFY", remarks: "Trying early" })
      .expect(400);

    // Step 1: Tehsil Admin verifies Mhow applicant
    const step1 = await request()
      .patch(`/api/admin/users/${mhowApplicantId}/verify`)
      .set("Authorization", `Bearer ${tehsilMhowToken}`)
      .send({ action: "VERIFY", remarks: "Verified by Mhow Tehsil" })
      .expect(200);

    expect(step1.body.data.verificationStage).toBe("DISTRICT_PENDING");
    expect(step1.body.data.tehsilVerification.status).toBe("VERIFIED");

    // Step 2: District Admin verifies Mhow applicant
    const step2 = await request()
      .patch(`/api/admin/users/${mhowApplicantId}/verify`)
      .set("Authorization", `Bearer ${districtIndoreToken}`)
      .send({ action: "VERIFY", remarks: "Verified by Indore District" })
      .expect(200);

    expect(step2.body.data.verificationStage).toBe("SUPERADMIN_PENDING");
    expect(step2.body.data.districtVerification.status).toBe("VERIFIED");

    // Step 3: Super Admin performs final verification
    const step3 = await request()
      .patch(`/api/superadmin/users/${mhowApplicantId}/verify`)
      .set("Authorization", `Bearer ${superAdminToken}`)
      .send({ action: "VERIFY", remarks: "Final approval granted" })
      .expect(200);

    expect(step3.body.data.verificationStage).toBe("VERIFIED");
    expect(step3.body.data.superAdminVerification.status).toBe("VERIFIED");

    // Public mobile status check shows complete 3-tier verification progress
    const lookupRes = await request()
      .get("/api/users/lookup?q=9833333333")
      .expect(200);

    expect(lookupRes.body.data.length).toBe(1);
    const record = lookupRes.body.data[0];
    expect(record.verificationStage).toBe("VERIFIED");
    expect(record.tehsilVerification.status).toBe("VERIFIED");
    expect(record.tehsilVerification.verifiedByName).toBe("Mhow Tehsil Admin");
    expect(record.districtVerification.status).toBe("VERIFIED");
    expect(record.districtVerification.verifiedByName).toBe("Indore District Admin");
    expect(record.superAdminVerification.status).toBe("VERIFIED");
    expect(record.superAdminVerification.verifiedByName).toBe("Root Super Admin");
  });
});
