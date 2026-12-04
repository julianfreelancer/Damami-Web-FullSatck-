import { describe, expect, it } from "vitest";
import type { CertificateRecord } from "../src/api/certificate.api";
import { filterCertificates, mergeUniqueOptions } from "../src/utils/certificateFilter";

const sampleCerts: CertificateRecord[] = [
  {
    id: "1",
    regId: "MDS/2026/00131",
    userName: "Ankit",
    fatherName: "Rameshwar",
    gotra: "Solanki",
    village: "Rau",
    tehsil: "Indore",
    district: "Indore",
    issuedDate: "2026-12-04",
    downloadCount: 0,
  },
  {
    id: "2",
    regId: "MDS/2026/00129",
    userName: "Ankit Rajput",
    fatherName: "Mohan",
    gotra: "Chouhan",
    village: "Batiagarh",
    tehsil: "Batiagarh",
    district: "Damoh",
    issuedDate: "2026-12-03",
    downloadCount: 2,
  },
  {
    id: "3",
    regId: "MDS/2026/00130",
    userName: "Ram Banana",
    fatherName: "Sohan",
    gotra: "Pawar",
    village: "Jobat",
    tehsil: "Jobat",
    district: "Alirajpur",
    issuedDate: "2026-12-03",
    downloadCount: 0,
  },
  {
    id: "4",
    regId: "MDS/2026/00100",
    userName: "Super Admin",
    district: "म.प्र.",
    issuedDate: "2026-12-03",
    downloadCount: 1,
  },
];

describe("filterCertificates", () => {
  it("returns all certificates when no filters are active", () => {
    expect(filterCertificates(sampleCerts, {})).toHaveLength(4);
  });

  it("filters by search across regId, name, fatherName, and district case-insensitively", () => {
    expect(filterCertificates(sampleCerts, { search: "00131" }).map((c) => c.id)).toEqual(["1"]);
    expect(filterCertificates(sampleCerts, { search: "rajput" }).map((c) => c.id)).toEqual(["2"]);
    expect(filterCertificates(sampleCerts, { search: "alirajpur" }).map((c) => c.id)).toEqual(["3"]);
    expect(filterCertificates(sampleCerts, { search: "rameshwar" }).map((c) => c.id)).toEqual(["1"]);
  });

  it("filters by download status", () => {
    expect(
      filterCertificates(sampleCerts, { downloadStatus: "downloaded" }).map((c) => c.id),
    ).toEqual(["2", "4"]);
    expect(
      filterCertificates(sampleCerts, { downloadStatus: "not_downloaded" }).map((c) => c.id),
    ).toEqual(["1", "3"]);
  });

  it("filters by district and tehsil case-insensitively", () => {
    expect(filterCertificates(sampleCerts, { district: "damoh" }).map((c) => c.id)).toEqual(["2"]);
    expect(
      filterCertificates(sampleCerts, { district: "Indore", tehsil: "indore" }).map((c) => c.id),
    ).toEqual(["1"]);
    expect(filterCertificates(sampleCerts, { district: "म.प्र." }).map((c) => c.id)).toEqual(["4"]);
  });

  it("filters by issuedDate and combines multiple criteria", () => {
    expect(filterCertificates(sampleCerts, { issuedDate: "2026-12-03" }).map((c) => c.id)).toEqual([
      "2",
      "3",
      "4",
    ]);

    expect(
      filterCertificates(sampleCerts, {
        search: "ankit",
        downloadStatus: "downloaded",
        issuedDate: "2026-12-03",
      }).map((c) => c.id),
    ).toEqual(["2"]);
  });
});

describe("mergeUniqueOptions", () => {
  it("merges and deduplicates options case-insensitively while preserving primary order", () => {
    expect(
      mergeUniqueOptions(["Indore", "Damoh"], ["indore", "म.प्र.", "", undefined, "Bhopal"]),
    ).toEqual(["Indore", "Damoh", "म.प्र.", "Bhopal"]);
  });
});
