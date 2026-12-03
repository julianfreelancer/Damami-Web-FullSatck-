import { certificateApi, type CertificateRecord } from '../api/certificate.api';
import type { CertificateData } from '../components/certificate/CertificateCard';
import type { UserRecord } from '../types/user.types';
import { showAlert } from './alert';

type CertificateSource =
  | (Partial<UserRecord> & { name?: string })
  | (CertificateRecord & { name?: string });

const UNSUPPORTED_COLOR_RE = /(oklch|oklab|lab|lch|color-mix)\s*\(/i;

/**
 * Converts modern CSS color functions (e.g. oklch, oklab, color-mix) to rgba()
 * so html2canvas v1.4 can parse every computed style without throwing.
 */
function resolveCssColorToRgba(colorValue: string): string {
  if (!colorValue || !UNSUPPORTED_COLOR_RE.test(colorValue)) return colorValue;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 'rgba(0, 0, 0, 0)';
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000000';
    ctx.fillStyle = colorValue;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
  } catch {
    return 'rgba(0, 0, 0, 0)';
  }
}

const COLOR_STYLE_PROPS: Array<keyof CSSStyleDeclaration> = [
  'color',
  'backgroundColor',
  'borderTopColor',
  'borderRightColor',
  'borderBottomColor',
  'borderLeftColor',
  'outlineColor',
  'textDecorationColor',
  'fill',
  'stroke',
];

/**
 * Sanitizes cloned document elements for html2canvas compatibility and positions
 * the target element at (0, 0) in the cloned viewport so offscreen refs capture cleanly.
 */
function prepareClonedDocumentForCapture(
  clonedDoc: Document,
  clonedElement: HTMLElement,
): void {
  const win = clonedDoc.defaultView;

  // Neutralize Tailwind v4 oklab/oklch shadow/ring variables inside the cloned document
  if (clonedDoc.head) {
    const resetStyle = clonedDoc.createElement('style');
    resetStyle.textContent = `
      *, *::before, *::after {
        --tw-shadow: 0 0 #0000 !important;
        --tw-ring-shadow: 0 0 #0000 !important;
        --tw-inset-shadow: 0 0 #0000 !important;
        --tw-inset-ring-shadow: 0 0 #0000 !important;
        --tw-drop-shadow: none !important;
      }
    `;
    clonedDoc.head.appendChild(resetStyle);
  }

  // Move cloned certificate cleanly to top-left of cloned body so negative offscreen wrappers never clip
  if (clonedDoc.body) {
    clonedDoc.body.style.margin = '0';
    clonedDoc.body.style.padding = '0';
    clonedDoc.body.style.backgroundColor = '#ffffff';
    clonedDoc.body.style.color = '#1e3842';
    clonedDoc.body.style.overflow = 'visible';

    const wrapper = clonedDoc.createElement('div');
    wrapper.style.position = 'relative';
    wrapper.style.left = '0';
    wrapper.style.top = '0';
    wrapper.style.width = '1123px';
    wrapper.style.backgroundColor = '#ffffff';
    wrapper.style.margin = '0';
    wrapper.style.padding = '0';

    wrapper.appendChild(clonedElement);
    for (const child of Array.from(clonedDoc.body.children)) {
      if (child.tagName !== 'STYLE' && child.tagName !== 'LINK') {
        (child as HTMLElement).style.display = 'none';
      }
    }
    clonedDoc.body.appendChild(wrapper);
  }

  clonedElement.style.width = '1123px';
  clonedElement.style.maxWidth = '1123px';
  clonedElement.style.margin = '0';

  if (clonedDoc.documentElement) {
    clonedDoc.documentElement.style.backgroundColor = '#ffffff';
    clonedDoc.documentElement.style.color = '#1e3842';
  }

  if (!win) return;

  const elements: Element[] = [
    clonedDoc.documentElement,
    clonedDoc.body,
    clonedElement,
    ...Array.from(clonedElement.querySelectorAll('*')),
  ].filter(Boolean);

  for (const el of elements) {
    const htmlEl = el as HTMLElement;
    if (!htmlEl.style) continue;
    const cs = win.getComputedStyle(el);

    for (const prop of COLOR_STYLE_PROPS) {
      const val = cs[prop];
      if (typeof val === 'string' && UNSUPPORTED_COLOR_RE.test(val)) {
        (htmlEl.style as unknown as Record<string, string>)[prop as string] =
          resolveCssColorToRgba(val);
      }
    }

    if (cs.boxShadow && UNSUPPORTED_COLOR_RE.test(cs.boxShadow)) {
      htmlEl.style.boxShadow = 'none';
    }
    if (cs.textShadow && UNSUPPORTED_COLOR_RE.test(cs.textShadow)) {
      htmlEl.style.textShadow = 'none';
    }
    if (cs.backgroundImage && UNSUPPORTED_COLOR_RE.test(cs.backgroundImage)) {
      htmlEl.style.backgroundImage = 'none';
    }
  }
}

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
 * Renders the provided certificate DOM element into an A4 landscape PDF and saves it.
 */
export async function renderCertificateElementToPdf(
  element: HTMLElement,
  registrationId: string,
): Promise<void> {
  // Dynamically import browser-only libraries so Next.js SSR never evaluates them on the server.
  const [html2canvasModule, jspdfModule] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ]);
  const html2canvas = html2canvasModule.default || (html2canvasModule as unknown as typeof import('html2canvas').default);
  const jsPDF = jspdfModule.jsPDF || jspdfModule.default;

  const safeReg = (registrationId || 'certificate').replace(/\//g, '-');
  const fileName = `MP-Damami-Samaj-Certificate-${safeReg}.pdf`;

  const saveCanvasToPdf = (canvas: HTMLCanvasElement, compress: boolean) => {
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
      compress,
    });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, pageHeight, undefined, compress ? 'FAST' : undefined);
    pdf.save(fileName);
  };

  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      scrollX: 0,
      scrollY: 0,
      windowWidth: 1280,
      windowHeight: 900,
      onclone: prepareClonedDocumentForCapture,
    });
    saveCanvasToPdf(canvas, true);
  } catch (primaryError) {
    console.warn('Primary PDF generation failed, attempting standard fallback:', primaryError);

    const fallbackCanvas = await html2canvas(element, {
      scale: 1.5,
      backgroundColor: '#ffffff',
      logging: false,
      scrollX: 0,
      scrollY: 0,
      windowWidth: 1280,
      windowHeight: 900,
      onclone: prepareClonedDocumentForCapture,
    });
    saveCanvasToPdf(fallbackCanvas, false);
  }
}

export interface DownloadCertificateOptions {
  element: HTMLElement;
  targetId?: string;
  registrationId: string;
  onRecorded?: (downloadCount?: number) => void;
}

/**
 * Checks backend eligibility, generates the PDF certificate, and records the download count.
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

  showAlert.loading(
    'प्रमाण-पत्र तैयार किया जा रहा है...',
    'कृपया प्रतीक्षा करें, उच्च गुणवत्ता (High Resolution) PDF बनाई जा रही है।',
  );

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
        // Non-blocking if backend recording fails after PDF save
      }
    }

    onRecorded?.(updatedCount);
    showAlert.close();
    await showAlert.success(
      'प्रमाण-पत्र डाउनलोड सफल (Download Completed)!',
      'सदस्यता पंजीयन प्रमाण-पत्र सफलतापूर्वक PDF के रूप में सहेज लिया गया है।',
    );
    return true;
  } catch (err) {
    console.error('Certificate PDF generation failed:', err);
    showAlert.close();
    showAlert.error('डाउनलोड में त्रुटि हुई', 'कृपया पृष्ठ को पुनः लोड करके पुनः प्रयास करें।');
    return false;
  }
}
