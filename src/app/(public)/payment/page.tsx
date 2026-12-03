'use client';

import dynamic from 'next/dynamic';

// html2canvas + jsPDF touch browser globals, so load this page on the client only.
const PaymentPage = dynamic(() => import('../../../views/PaymentPage'), { ssr: false });

export default function Page() {
  return <PaymentPage />;
}
