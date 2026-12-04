import React, { useRef, useState } from 'react';
import { useNavigate } from '@/lib/router';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileText,
  LockKeyhole,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { userApi } from '../api/user.api';
import { useLanguage } from '../contexts/LanguageContext';
import type { UserRecord } from '../types/user.types';
import { sanitizeMobile } from '../utils/sanitize';
import { showAlert } from '../utils/alert';
import { CertificateCard } from '../components/certificate/CertificateCard';
import { VerificationStageBadge } from '../components/common/VerificationStageBadge';
import { VerificationTimeline } from '../components/common/VerificationTimeline';
import { buildCertificateData, executeCertificateDownload } from '../utils/certificateDownload';

export default function CertificateLookupPage() {
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const isHi = language === 'hi';

  const [mobile, setMobile] = useState('');
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [matches, setMatches] = useState<UserRecord[]>([]);
  const [selectedMember, setSelectedMember] = useState<UserRecord | null>(null);
  const [downloading, setDownloading] = useState(false);

  const certRef = useRef<HTMLDivElement>(null);

  const resetState = () => {
    setMobile('');
    setSearched(false);
    setMatches([]);
    setSelectedMember(null);
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeMobile(mobile);
    if (cleaned.length !== 10) {
      showAlert.warning(
        isHi ? 'मान्य मोबाइल नंबर दर्ज करें' : 'Enter Valid Mobile Number',
        isHi
          ? 'कृपया पंजीकृत 10 अंकों का मोबाइल नंबर दर्ज करें।'
          : 'Please enter your registered 10-digit mobile number.',
      );
      return;
    }

    setSearching(true);
    setSearched(false);
    setSelectedMember(null);

    try {
      const results = (await userApi.lookupMember(cleaned)) as UserRecord[];
      setMatches(results);
      setSearched(true);
      if (results.length === 1) {
        setSelectedMember(results[0]);
      }
    } catch {
      showAlert.error(
        isHi ? 'खोजने में त्रुटि' : 'Lookup Failed',
        isHi ? 'कृपया पुनः प्रयास करें।' : 'Unable to verify mobile number. Please try again.',
      );
    } finally {
      setSearching(false);
    }
  };

  const handleGoToPayment = () => {
    if (selectedMember) {
      localStorage.setItem('current_applicant_record', JSON.stringify(selectedMember));
      window.dispatchEvent(new Event('applicant-record-updated'));
    }
    navigate('/payment');
  };

  const handleDownload = async () => {
    if (!selectedMember || !certRef.current || downloading) return;
    if (selectedMember.paymentStatus !== 'paid' || selectedMember.verificationStage !== 'VERIFIED') return;

    setDownloading(true);
    try {
      const certData = buildCertificateData(selectedMember);
      await executeCertificateDownload({
        element: certRef.current,
        targetId: selectedMember.id || selectedMember.regId,
        registrationId: certData.registration,
        onRecorded: (newCount) => {
          setSelectedMember((prev) =>
            prev
              ? {
                  ...prev,
                  certificateDownloaded: true,
                  certificateDownloadCount: newCount ?? (prev.certificateDownloadCount || 0) + 1,
                }
              : prev,
          );
        },
      });
    } finally {
      setDownloading(false);
    }
  };

  const isPaid = selectedMember?.paymentStatus === 'paid';
  const isPending = selectedMember?.paymentStatus === 'pending';
  const verificationStage = selectedMember?.verificationStage || 'TEHSIL_PENDING';
  const isFullyVerified = verificationStage === 'VERIFIED';
  const isRejected = verificationStage === 'REJECTED';
  const certData = selectedMember ? buildCertificateData(selectedMember) : null;

  const rejectionRemarks =
    selectedMember?.tehsilVerification?.status === 'REJECTED'
      ? selectedMember.tehsilVerification.remarks
      : selectedMember?.districtVerification?.status === 'REJECTED'
        ? selectedMember.districtVerification.remarks
        : selectedMember?.superAdminVerification?.remarks;

  return (
    <div className="space-y-6 pb-10">
      {/* Top Back Navigation */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/information')}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-extrabold text-slate-700 shadow-2xs hover:bg-slate-50 transition"
        >
          <ArrowLeft size={16} />
          {t.backToInfo}
        </button>
      </div>

      {/* Hero Mobile Lookup Card */}
      <div className="rounded-3xl border border-teal-200 bg-gradient-to-r from-[#0f4c5c] via-[#135b6d] to-[#244755] p-6 sm:p-8 text-white shadow-xl">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold text-amber-200 backdrop-blur-md">
            <Award size={14} />
            {isHi ? 'सदस्यता स्थिति एवं प्रमाण-पत्र पोर्टल' : 'Membership Status & Certificate Portal'}
          </div>

          <h1 className="text-2xl sm:text-3xl font-black">
            {isHi
              ? 'आवेदन स्थिति जांचें व प्रमाण-पत्र डाउनलोड करें'
              : 'Check Status & Download Certificate'}
          </h1>

          <p className="text-xs sm:text-sm text-teal-100 leading-relaxed">
            {isHi
              ? 'अपना पंजीकृत 10 अंकों का मोबाइल नंबर दर्ज करें। यहाँ आप अपने आवेदन की सत्यापन स्थिति (तहसील → जिला → सुपर एडमिन) देख सकते हैं और सत्यापन व ₹500 शुल्क भुगतान पूर्ण होने पर प्रमाण-पत्र डाउनलोड कर सकते हैं।'
              : 'Enter your registered 10-digit mobile number to track your Tehsil → District → Super Admin verification status and download your membership certificate once verified and paid.'}
          </p>

          <form onSubmit={handleLookup} className="pt-2">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Phone
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-teal-200"
                />
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(sanitizeMobile(e.target.value))}
                  placeholder={
                    isHi
                      ? '10 अंकों का मोबाइल नंबर दर्ज करें (उदा. 9826011223)'
                      : 'Enter 10-digit mobile number (e.g. 9826011223)'
                  }
                  className="w-full rounded-2xl border border-white/25 bg-white/10 pl-11 pr-4 py-3.5 text-sm font-bold text-white placeholder:text-teal-200/70 outline-none focus:border-amber-300 focus:bg-white/15"
                  autoFocus
                />
              </div>

              <button
                type="submit"
                disabled={searching}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-400 px-6 py-3.5 text-sm font-black text-slate-950 shadow-lg hover:bg-amber-300 transition disabled:opacity-60"
              >
                <Search size={17} />
                {searching
                  ? isHi
                    ? 'जांच हो रही है...'
                    : 'Checking...'
                  : isHi
                    ? 'स्थिति जांचें'
                    : 'Check Status'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Multiple matches selector */}
      {searched && matches.length > 1 && !selectedMember && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-black text-slate-900">
            {isHi
              ? `${matches.length} पंजीकृत सदस्य मिले — कृपया अपना नाम चुनें:`
              : `${matches.length} registrations found — select your record:`}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {matches.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMember(m)}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left hover:border-teal-600 hover:bg-teal-50/40 transition"
              >
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-slate-900 truncate">{m.name}</p>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5 truncate">
                    {m.regId} • {[m.tehsil, m.district].filter(Boolean).join(', ') || '-'}
                  </p>
                </div>
                <VerificationStageBadge stage={m.verificationStage} compact />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* No record found */}
      {searched && matches.length === 0 && (
        <div className="rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center space-y-3 shadow-xs">
          <h2 className="text-lg font-black text-rose-900">
            {isHi ? 'कोई पंजीकरण नहीं मिला' : 'No Registration Found'}
          </h2>
          <p className="mx-auto max-w-md text-xs sm:text-sm font-medium text-rose-700">
            {isHi
              ? 'इस मोबाइल नंबर से कोई आवेदन दर्ज नहीं है। कृपया सही मोबाइल नंबर जांचें या नया सदस्यता आवेदन फॉर्म भरें।'
              : 'No member record was found for this mobile number. Please verify the number or fill out the membership application form.'}
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={resetState}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-rose-300 bg-white px-4 py-2.5 text-xs font-extrabold text-rose-800 hover:bg-rose-100 transition"
            >
              <RotateCcw size={14} />
              {isHi ? 'पुनः प्रयास करें' : 'Try Another Number'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/form')}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-primary px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-primary-hover transition"
            >
              <FileText size={14} />
              {isHi ? 'नया आवेदन फॉर्म भरें' : 'Fill Membership Form'}
            </button>
          </div>
        </div>
      )}

      {/* Selected Member Result */}
      {selectedMember && (
        <div className="space-y-6">
          {/* Member Summary + 4-Step Verification Status Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary text-white shadow-sm">
                  <UserCheck size={22} />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900">{selectedMember.name}</h2>
                  <p className="text-xs font-semibold text-slate-500">
                    {selectedMember.fatherName ? `${t.fatherName}: ${selectedMember.fatherName} • ` : ''}
                    Reg ID: <span className="font-bold text-teal-800">{selectedMember.regId || 'N/A'}</span>
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                    <MapPin size={12} className="text-teal-700" />
                    {[selectedMember.village, selectedMember.tehsil, selectedMember.district]
                      .filter(Boolean)
                      .join(', ') || '-'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <VerificationStageBadge stage={selectedMember.verificationStage} />

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
                    isPaid
                      ? 'bg-emerald-100 text-emerald-800'
                      : isPending
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {isPaid ? (
                    <>
                      <CheckCircle2 size={14} />
                      {isHi ? 'भुगतान सत्यापित' : 'Payment Verified'}
                    </>
                  ) : isPending ? (
                    <>
                      <Clock size={14} />
                      {isHi ? 'भुगतान लंबित' : 'Payment Pending'}
                    </>
                  ) : (
                    <>
                      <LockKeyhole size={14} />
                      {isHi ? 'भुगतान बकाया' : 'Payment Unpaid'}
                    </>
                  )}
                </span>

                <button
                  type="button"
                  onClick={resetState}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  <RotateCcw size={13} />
                  {isHi ? 'दूसरा नंबर खोजें' : 'Search Another'}
                </button>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-5">
              <p className="mb-3 text-xs font-black uppercase tracking-wider text-slate-500">
                {isHi
                  ? 'आवेदन सत्यापन प्रगति (तहसील → जिला → सुपर एडमिन)'
                  : 'Verification Progress (Tehsil → District → Super Admin)'}
              </p>
              <VerificationTimeline user={selectedMember} />
            </div>
          </div>

          {/* Verified + Paid -> Full Certificate Preview + Download Button */}
          {isFullyVerified && isPaid && certData ? (
            <div className="space-y-5">
              <div className="rounded-3xl border border-slate-200 bg-slate-100 p-3 sm:p-5">
                <div className="mb-3 flex items-center justify-between px-1">
                  <p className="text-xs font-black uppercase tracking-wider text-slate-500">
                    {isHi ? 'प्रमाण-पत्र पूर्वावलोकन' : 'Certificate Preview'}
                  </p>
                  <span className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-slate-500 shadow-2xs">
                    A4 Landscape
                  </span>
                </div>

                <div className="w-full overflow-x-auto rounded-2xl bg-slate-200/70 p-2 sm:p-4">
                  <div className="mx-auto w-full min-w-[750px] max-w-[1050px]">
                    <CertificateCard certificateRef={certRef} data={certData} t={t} />
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={downloading}
                onClick={handleDownload}
                className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-emerald-600 px-6 py-4 text-base font-black text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition disabled:opacity-60"
              >
                <Download size={20} />
                {downloading ? t.downloading : t.downloadCertificate}
              </button>
            </div>
          ) : isRejected ? (
            /* Rejected Notice */
            <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 sm:p-8 text-center space-y-3">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-100 text-rose-700">
                <XCircle size={28} />
              </div>
              <h3 className="text-lg font-black text-rose-950">
                {isHi ? 'आवेदन सत्यापन अस्वीकृत किया गया' : 'Application Verification Rejected'}
              </h3>
              <p className="mx-auto max-w-xl text-xs sm:text-sm font-semibold text-rose-800 leading-relaxed">
                {rejectionRemarks ||
                  (isHi
                    ? 'आपका आवेदन सत्यापन के दौरान अस्वीकृत कर दिया गया है। अधिक जानकारी के लिए संबंधित तहसील या जिला एडमिन से संपर्क करें।'
                    : 'Your application was rejected during verification. Please contact your Tehsil or District Admin for details.')}
              </p>
            </div>
          ) : !isFullyVerified ? (
            /* Awaiting Tehsil / District / Super Admin Verification */
            <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 sm:p-8 text-center space-y-4">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-100 text-amber-700">
                <Clock size={28} />
              </div>
              <h3 className="text-lg font-black text-amber-950">
                {verificationStage === 'TEHSIL_PENDING'
                  ? isHi
                    ? 'तहसील एडमिन सत्यापन प्रक्रियाधीन है'
                    : 'Awaiting Tehsil Admin Verification'
                  : verificationStage === 'DISTRICT_PENDING'
                    ? isHi
                      ? 'जिला एडमिन सत्यापन प्रक्रियाधीन है'
                      : 'Awaiting District Admin Verification'
                    : isHi
                      ? 'सुपर एडमिन अंतिम स्वीकृति प्रक्रियाधीन है'
                      : 'Awaiting Final Super Admin Approval'}
              </h3>
              <p className="mx-auto max-w-xl text-xs sm:text-sm font-semibold text-amber-800 leading-relaxed">
                {verificationStage === 'TEHSIL_PENDING'
                  ? isHi
                    ? 'आपका आवेदन वर्तमान में तहसील एडमिन के पास सत्यापन हेतु लंबित है। तहसील → जिला → सुपर एडमिन सत्यापन और शुल्क भुगतान पूर्ण होने के बाद प्रमाण-पत्र डाउनलोड उपलब्ध होगा।'
                    : 'Your application is awaiting Tehsil Admin verification. Certificate download unlocks after Tehsil → District → Super Admin approval and payment.'
                  : verificationStage === 'DISTRICT_PENDING'
                    ? isHi
                      ? 'तहसील सत्यापन पूर्ण हो चुका है। अब जिला एडमिन और फिर सुपर एडमिन सत्यापन के बाद प्रमाण-पत्र डाउनलोड उपलब्ध होगा।'
                      : 'Tehsil verification is complete. Awaiting District Admin and Super Admin approval.'
                    : isHi
                      ? 'तहसील व जिला सत्यापन पूर्ण हो चुका है। अब सुपर एडमिन की अंतिम स्वीकृति प्रतीक्षित है।'
                      : 'Tehsil and District verifications are complete. Awaiting final Super Admin approval.'}
              </p>
              {!isPaid && (
                <button
                  type="button"
                  onClick={handleGoToPayment}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-7 py-3.5 text-sm font-black text-white shadow-lg shadow-primary/20 hover:bg-primary-hover transition"
                >
                  <CreditCard size={18} />
                  {isHi ? 'अभी ₹500 भुगतान करें' : 'Proceed to Pay ₹500'}
                </button>
              )}
            </div>
          ) : isPending ? (
            /* Verified but Payment Pending */
            <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 sm:p-8 text-center space-y-4">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-100 text-amber-700">
                <Clock size={28} />
              </div>
              <h3 className="text-lg font-black text-amber-950">
                {isHi ? 'भुगतान सत्यापन लंबित है' : 'Payment Verification Pending'}
              </h3>
              <p className="mx-auto max-w-xl text-xs sm:text-sm font-semibold text-amber-800 leading-relaxed">
                {isHi
                  ? 'आपका आवेदन सत्यापित हो चुका है। भुगतान विवरण की सुपर एडमिन द्वारा जांच होते ही आप प्रमाण-पत्र डाउनलोड कर पाएंगे।'
                  : 'Your application is verified. Once Super Admin confirms your payment proof, your certificate will unlock.'}
              </p>
              <button
                type="button"
                onClick={handleGoToPayment}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-600 px-6 py-3 text-sm font-black text-white shadow-md hover:bg-amber-700 transition"
              >
                <CreditCard size={17} />
                {isHi ? 'भुगतान पृष्ठ देखें' : 'View Payment Page'}
              </button>
            </div>
          ) : (
            /* Verified but Unpaid */
            <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 sm:p-8 text-center space-y-4">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-100 text-rose-700">
                <LockKeyhole size={28} />
              </div>
              <h3 className="text-lg font-black text-rose-950">
                {isHi
                  ? 'प्रमाण-पत्र डाउनलोड करने के लिए भुगतान आवश्यक है'
                  : 'Payment Required to Download Certificate'}
              </h3>
              <p className="mx-auto max-w-xl text-xs sm:text-sm font-semibold text-rose-800 leading-relaxed">
                {isHi
                  ? 'आपका आवेदन सत्यापित है, लेकिन ₹500 सदस्यता शुल्क भुगतान अभी पूरा नहीं हुआ है। कृपया भुगतान पूरा करें, जिसके बाद प्रमाण-पत्र डाउनलोड के लिए उपलब्ध हो जाएगा।'
                  : 'Your application is verified, but your ₹500 membership fee payment is not completed yet. Complete payment to unlock your certificate.'}
              </p>
              <button
                type="button"
                onClick={handleGoToPayment}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-7 py-3.5 text-sm font-black text-white shadow-lg shadow-primary/20 hover:bg-primary-hover transition"
              >
                <CreditCard size={18} />
                {isHi ? 'अभी ₹500 भुगतान करें' : 'Proceed to Pay ₹500'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
