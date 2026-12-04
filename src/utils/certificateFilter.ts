import type { CertificateRecord } from '../api/certificate.api';

export type CertificateDownloadFilter = 'all' | 'downloaded' | 'not_downloaded';

export interface CertificateFilterCriteria {
  search?: string;
  downloadStatus?: CertificateDownloadFilter;
  district?: string;
  tehsil?: string;
  issuedDate?: string;
}

/**
 * Filter issued certificate records by search text, download status, location, and issued date.
 */
export function filterCertificates(
  certificates: CertificateRecord[],
  criteria: CertificateFilterCriteria,
): CertificateRecord[] {
  const query = (criteria.search || '').trim().toLowerCase();
  const downloadStatus = criteria.downloadStatus || 'all';
  const district = (criteria.district || '').trim().toLowerCase();
  const tehsil = (criteria.tehsil || '').trim().toLowerCase();
  const issuedDate = (criteria.issuedDate || '').trim();

  return certificates.filter((cert) => {
    if (query) {
      const searchableFields = [
        cert.regId,
        cert.userName,
        cert.fatherName,
        cert.district,
        cert.tehsil,
        cert.village,
        cert.place,
        cert.gotra,
      ];
      const matchesQuery = searchableFields.some(
        (field) => Boolean(field && field.toLowerCase().includes(query)),
      );
      if (!matchesQuery) return false;
    }

    const downloads = cert.downloadCount || 0;
    if (downloadStatus === 'downloaded' && downloads <= 0) {
      return false;
    }
    if (downloadStatus === 'not_downloaded' && downloads > 0) {
      return false;
    }

    if (district && (cert.district || '').trim().toLowerCase() !== district) {
      return false;
    }

    if (tehsil && (cert.tehsil || '').trim().toLowerCase() !== tehsil) {
      return false;
    }

    if (issuedDate && cert.issuedDate !== issuedDate) {
      return false;
    }

    return true;
  });
}

/**
 * Merge primary dropdown options with extra values from loaded records, deduplicated case-insensitively.
 */
export function mergeUniqueOptions(
  primary: string[],
  extras: Array<string | undefined>,
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of [...primary, ...extras]) {
    const trimmed = (item || '').trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }

  return result;
}
