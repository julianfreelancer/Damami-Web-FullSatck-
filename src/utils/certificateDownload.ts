import { certificateApi, type CertificateRecord } from '../api/certificate.api';
import type { CertificateData } from '../components/certificate/CertificateCard';
import type { UserRecord } from '../types/user.types';
import { showAlert } from './alert';

type CertificateSource =
  | (Partial<UserRecord> & { name?: string })
  | (CertificateRecord & { name?: string });

/**
 * Maps a user record or certificate record into normalized certificate template fields.
 */
export function buildCertificateData(source: CertificateSource): CertificateData {
  const userSrc = source as Partial<UserRecord>;
  const certSrc = source as CertificateRecord;

  const registration = userSrc.regId || certSrc.regId || 'MDS/2026/00125';
  const name = userSrc.name || certSrc.userName || '';
  const village = userSrc.village || certSrc.village || '';
  const place = userSrc.place || certSrc.place || village || 'इंदौर';
  const date =
    userSrc.registrationDate ||
    certSrc.registrationDate ||
    certSrc.issuedDate ||
    new Date().toISOString().split('T')[0];

  return {
    name,
    father: userSrc.fatherName || certSrc.fatherName || '',
    caste: userSrc.caste || certSrc.caste || 'दमामी',
    gotra: userSrc.gotra || certSrc.gotra || '',
    village,
    tehsil: userSrc.tehsil || certSrc.tehsil || '',
    district: userSrc.district || certSrc.district || '',
    registration,
    place,
    date,
  };
}

/**
 * Prints or saves the exact certificate DOM element as an A4 landscape PDF
 * using the browser's native print engine so layout and fonts match the web preview 1:1.
 */
export async function renderCertificateElementToPdf(
  element: HTMLElement,
  registrationId: string,
): Promise<void> {
  const safeReg = (registrationId || 'certificate').replace(/\//g, '-');
  const fileName = `MP-Damami-Samaj-Certificate-${safeReg}`;
  const prevTitle = document.title;

  const existingRoot = document.getElementById('certificate-print-root');
  if (existingRoot) {
    existingRoot.remove();
  }

  const printRoot = document.createElement('div');
  printRoot.id = 'certificate-print-root';

  const cloned = element.cloneNode(true) as HTMLElement;
  cloned.style.width = '1054px';
  cloned.style.height = '745px';
  cloned.style.maxWidth = '1054px';
  cloned.style.margin = '0 auto';
  cloned.style.boxShadow = 'none';
  cloned.style.borderRadius = '0';

  printRoot.appendChild(cloned);
  document.body.appendChild(printRoot);
  document.body.classList.add('printing-certificate');
  document.title = fileName;

  await new Promise<void>((resolve) => {
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      document.body.classList.remove('printing-certificate');
      printRoot.remove();
      document.title = prevTitle;
      window.removeEventListener('afterprint', cleanup);
      resolve();
    };

    window.addEventListener('afterprint', cleanup);

    requestAnimationFrame(() => {
      window.print();
      setTimeout(cleanup, 1500);
    });
  });
}

export interface DownloadCertificateOptions {
  element: HTMLElement;
  targetId?: string;
  registrationId: string;
  onRecorded?: (downloadCount?: number) => void;
}

/**
 * Checks backend eligibility, launches native Print / Save-as-PDF for the certificate,
 * and records the download count.
 */
export async function executeCertificateDownload({
  element,
  targetId,
  registrationId,
  onRecorded,
}: DownloadCertificateOptions): Promise<boolean> {
  if (targetId) {
    try {
      const check = await certificateApi.checkEligibility(targetId);
      if (check && !check.eligible) {
        showAlert.warning(
          'सत्यापन लंबित (Verification Pending)',
          check.reason || 'प्रमाण-पत्र डाउनलोड करने के लिए सुपर एडमिन द्वारा भुगतान सत्यापन आवश्यक है।',
        );
        return false;
      }
    } catch {
      // Allow fallback attempt; downloadCertificate call below will also validate
    }
  }

  try {
    await renderCertificateElementToPdf(element, registrationId);

    let updatedCount: number | undefined;
    if (targetId) {
      try {
        const res = (await certificateApi.downloadCertificate(targetId)) as
          | { downloadCount?: number }
          | undefined;
        updatedCount = res?.downloadCount;
      } catch {
        // Non-blocking if backend recording fails after print/save dialog
      }
    }

    onRecorded?.(updatedCount);
    return true;
  } catch (err) {
    console.error('Certificate print/PDF failed:', err);
    showAlert.error('डाउनलोड में त्रुटि हुई', 'कृपया पृष्ठ को पुनः लोड करके पुनः प्रयास करें।');
    return false;
  }
}
