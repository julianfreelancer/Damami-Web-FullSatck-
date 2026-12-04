import { useRef, useState, useEffect } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  LockKeyhole,
  QrCode,
  Award,
  Maximize2,
  Minimize2,
  Search,
  RefreshCw,
  UserCheck,
  Sparkles,
} from "lucide-react";
import { useNavigate } from '@/lib/router';
import { useLanguage } from "../contexts/LanguageContext";
import { useAuth } from "../contexts/AuthContext";
import { userApi } from "../api/user.api";
import { showAlert } from "../utils/alert";
import type { UserRecord } from "../types/user.types";
import { sanitizeAlphanumeric } from "../utils/sanitize";
import { paymentUtrSchema } from "../schemas/user.schema";
import { CertificateCard } from "../components/certificate/CertificateCard";
import { buildCertificateData, executeCertificateDownload } from "../utils/certificateDownload";

export default function PaymentPage() {
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const { user } = useAuth();
  const [downloading, setDownloading] = useState(false);
  const [userData, setUserData] = useState<UserRecord | null>(null);
  const [fullView, setFullView] = useState(false);
  const [utrNumber, setUtrNumber] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const certificateRef = useRef<HTMLDivElement>(null);

  const fetchUserData = () => {
    // 1. Try to load from localStorage first (for public applicant)
    const localRaw = localStorage.getItem('current_applicant_record');
    let localApplicant: UserRecord | null = null;
    if (localRaw) {
      try {
        localApplicant = JSON.parse(localRaw);
      } catch (e) {
        // ignore
      }
    }

    const hasToken = Boolean(localStorage.getItem('auth_token'));
    const targetId = localApplicant?.id || localApplicant?.regId || user?.id;

    if (hasToken && targetId) {
      userApi.getCurrentUser(targetId).then((res) => {
        if (res) {
          setUserData(res);
          localStorage.setItem('current_applicant_record', JSON.stringify(res));
        } else if (localApplicant) {
          setUserData(localApplicant);
        }
      });
    } else if (localApplicant?.regId) {
      setUserData(localApplicant);
      userApi.lookupMember(localApplicant.regId).then((results) => {
        if (results && results.length > 0) {
          const matched = results.find((r) => r.id === localApplicant?.id) || results[0];
          setUserData(matched);
          localStorage.setItem('current_applicant_record', JSON.stringify(matched));
        }
      });
    } else if (localApplicant) {
      setUserData(localApplicant);
    }
  };

  useEffect(() => {
    fetchUserData();
    const handleApplicantUpdate = () => fetchUserData();
    window.addEventListener('applicant-record-updated', handleApplicantUpdate);
    return () => {
      window.removeEventListener('applicant-record-updated', handleApplicantUpdate);
    };
  }, [user]);

  const isPaid = userData?.paymentStatus === 'paid';
  const isPending = userData?.paymentStatus === 'pending';
  const isFullyVerified =
    !userData?.verificationStage || userData.verificationStage === 'VERIFIED';
  const canDownloadCertificate = isPaid && isFullyVerified;

  const certData = buildCertificateData({
    ...userData,
    name: userData?.name || user?.name || '',
    place: userData?.place || userData?.village || '',
  });

  const handleCompletePayment = async () => {
    // Validate UTR / Transaction ID using Zod schema
    const utrValidation = paymentUtrSchema.safeParse(utrNumber);
    if (!utrValidation.success) {
      showAlert.warning(
        'अमान्य UTR नंबर (Invalid Transaction ID)',
        utrValidation.error.issues[0]?.message || 'कृपया मान्य UTR नंबर दर्ज करें।',
      );
      return;
    }

    const confirmed = await showAlert.confirm(
      'भुगतान की पुष्टि करें (Confirm Payment)',
      'क्या आपने दिए गए QR कोड को स्कैन करके ₹500 का शुल्क भुगतान कर दिया है? आपका संदर्भ सुपर एडमिन को बैंक खाता विवरण (Bank Statement) से सत्यापन हेतु प्रेषित किया जाएगा।',
      'हाँ, भुगतान कर दिया है',
      'रद्द करें',
    );

    if (!confirmed) return;

    setSubmittingPayment(true);
    try {
      showAlert.loading('भुगतान दर्ज किया जा रहा है...', 'कृपया प्रतीक्षा करें');
      await userApi.submitPaymentProof({
        transactionRef: utrNumber,
        userId: userData?.id,
        regId: userData?.regId,
      });
      showAlert.close();
      await showAlert.success(
        'भुगतान अनुरोध दर्ज हुआ (Payment Submitted)!',
        'आपका भुगतान संदर्भ सफलतापूर्ण दर्ज कर लिया गया है। सुपर एडमिन बैंक खाता विवरण (Bank Statement) से मिलान करके आपके भुगतान को सत्यापित करेंगे। सत्यापन पूर्ण होते ही आपका प्रमाण-पत्र सक्रिय और डाउनलोड के लिए उपलब्ध हो जाएगा।',
      );
      fetchUserData();
    } catch (err: any) {
      showAlert.close();
      await showAlert.error(
        'त्रुटि (Error)',
        err?.response?.data?.message || 'भुगतान विवरण दर्ज करने में विफल।',
      );
    } finally {
      setSubmittingPayment(false);
    }
  };

  const downloadCertificate = async () => {
    if (!certificateRef.current || downloading) return;

    const targetId = user?.id || userData?.id || userData?.regId;
    setDownloading(true);
    try {
      await executeCertificateDownload({
        element: certificateRef.current,
        targetId,
        registrationId: certData.registration,
      });
    } finally {
      setDownloading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      showAlert.warning('अपूर्ण जानकारी', 'कृपया पंजीकरण क्रमांक (RegId), मोबाइल नंबर या नाम दर्ज करें।');
      return;
    }

    setIsSearching(true);
    try {
      const results = await userApi.lookupMember(searchQuery.trim());
      setSearchResults(results);
      if (results.length === 1) {
        const single = results[0];
        const hasToken = Boolean(localStorage.getItem('auth_token'));
        const full = hasToken
          ? (await userApi.getCurrentUser(single.id)) || (single as UserRecord)
          : (single as UserRecord);
        if (full) {
          setUserData(full);
          localStorage.setItem('current_applicant_record', JSON.stringify(full));
          showAlert.success('रिकॉर्ड मिल गया', `${full.name} का पंजीयन रिकॉर्ड लोड हो गया है।`);
        }
      } else if (results.length === 0) {
        showAlert.warning('कोई रिकॉर्ड नहीं मिला', 'दर्ज किए गए विवरण के साथ कोई पंजीकृत सदस्य नहीं मिला। कृपया जांच कर पुनः प्रयास करें।');
      }
    } catch (err: any) {
      showAlert.error('त्रुटि', 'सर्च करने में समस्या हुई। कृपया पुनः प्रयास करें।');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectMember = async (member: any) => {
    try {
      showAlert.loading('विवरण लोड हो रहा है...', 'कृपया प्रतीक्षा करें');
      const hasToken = Boolean(localStorage.getItem('auth_token'));
      const full = hasToken
        ? (await userApi.getCurrentUser(member.id)) || (member as UserRecord)
        : (member as UserRecord);
      showAlert.close();
      if (full) {
        setUserData(full);
        localStorage.setItem('current_applicant_record', JSON.stringify(full));
        setSearchResults([]);
        showAlert.success('रिकॉर्ड लोड हुआ', `${full.name} का पंजीयन विवरण लोड कर लिया गया है।`);
      }
    } catch (e) {
      showAlert.close();
      showAlert.error('त्रुटि', 'विवरण लोड नहीं हो सका');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Search Hero Section */}
      <div className="rounded-3xl border border-teal-200 bg-gradient-to-r from-teal-900 via-teal-800 to-slate-900 p-6 text-white shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-wide text-teal-200 backdrop-blur-md mb-2">
              <Sparkles size={13} className="text-amber-300" />
              सदस्यता प्रमाण पत्र व पंजीयन स्थिति
            </span>
            <h1 className="text-xl md:text-2xl font-black">
              🔍 अपना प्रमाण पत्र खोजें व स्थिति जांचें
            </h1>
            <p className="text-xs text-teal-100/80 mt-1">
              यदि आपने पहले फॉर्म भरा है तो अपना <strong>RegId (पंजीकरण क्रमांक), मोबाइल नंबर या नाम</strong> दर्ज करके तुरंत प्रमाण पत्र डाउनलोड करें।
            </p>
          </div>

          <button
            onClick={() => navigate("/form")}
            className="inline-flex items-center gap-2 self-start md:self-center rounded-xl bg-white/10 px-4 py-2 text-xs font-bold text-teal-100 hover:bg-white/20 transition border border-white/20"
          >
            <ArrowLeft size={15} />
            {t.backToFormBtn}
          </button>
        </div>

        {/* Live Search Bar */}
        <form onSubmit={handleSearch} className="mt-5 flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={language === 'hi' ? 'पंजीकरण क्रमांक (उदा. DS-2026-0001), 10-अंकीय मोबाइल या नाम दर्ज करें...' : 'Enter Reg ID, 10-digit mobile, or member name...'}
              className="w-full rounded-2xl border border-teal-400/40 bg-white/95 py-3 pl-10 pr-4 text-sm font-semibold text-slate-900 outline-none placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-teal-400/30 transition shadow-inner"
            />
          </div>
          <button
            type="submit"
            disabled={isSearching}
            className="flex items-center justify-center gap-2 rounded-2xl bg-amber-500 hover:bg-amber-600 px-6 py-3 text-sm font-black text-slate-950 shadow-md transition disabled:opacity-50 shrink-0"
          >
            <Search size={16} />
            {isSearching ? (language === 'hi' ? 'खोज रहे हैं...' : 'Searching...') : (language === 'hi' ? 'सर्च करें' : 'Search')}
          </button>
        </form>

        {/* Multiple Search Results Selector */}
        {searchResults.length > 1 ? (
          <div className="mt-4 rounded-2xl bg-white/10 p-4 border border-white/20 backdrop-blur-md animate-fadeIn">
            <p className="text-xs font-bold text-amber-200 mb-2">
              📋 {searchResults.length} {language === 'hi' ? 'रिकॉर्ड मिले - कृपया अपना नाम चुनें:' : 'records found - please select your name:'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {searchResults.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSelectMember(m)}
                  className="flex items-center justify-between p-3 rounded-xl bg-white/90 hover:bg-white text-slate-900 text-left transition shadow-sm"
                >
                  <div>
                    <p className="text-xs font-extrabold text-slate-900">{m.name} {m.fatherName ? `(${t.fatherName}: ${m.fatherName})` : ''}</p>
                    <p className="text-[11px] text-slate-500">
                      RegId: <span className="font-mono font-bold text-teal-700">{m.regId || 'N/A'}</span> • {t.villageLabel}: {m.village || 'N/A'}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                      m.paymentStatus === 'paid'
                        ? 'bg-emerald-100 text-emerald-800'
                        : m.paymentStatus === 'pending'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {m.paymentStatus === 'paid' ? t.paid : m.paymentStatus === 'pending' ? t.pending : t.unpaid}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {/* Active Loaded Profile Banner */}
        {userData ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/10 px-4 py-2.5 border border-white/15 text-xs">
            <div className="flex items-center gap-2">
              <UserCheck size={16} className="text-emerald-300" />
              <span>
                {language === 'hi' ? 'सक्रिय सदस्य:' : 'Active Member:'} <strong className="text-white">{userData.name}</strong> • RegId: <strong className="font-mono text-teal-200">{userData.regId || 'N/A'}</strong> • {language === 'hi' ? 'स्थिति:' : 'Status:'} 
                <span className={`ml-1 font-bold ${isPaid ? 'text-emerald-300' : isPending ? 'text-amber-300' : 'text-rose-300'}`}>
                  {isPaid ? t.paid : isPending ? (language === 'hi' ? 'सत्यापन समीक्षाधीन' : 'Verification Pending') : t.unpaid}
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setUserData(null);
                localStorage.removeItem('current_applicant_record');
                setSearchResults([]);
                setSearchQuery('');
              }}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-200 hover:text-white underline"
            >
              <RefreshCw size={12} />
              {language === 'hi' ? 'दूसरा सदस्य खोजें' : 'Search another member'}
            </button>
          </div>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* Payment Sidebar */}
        <aside className="h-fit rounded-[2rem] border border-slate-200 bg-white p-5 sm:p-6 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
              <QrCode size={22} />
            </div>

            <div>
              <h2 className="text-xl font-black text-primary">
                {t.paymentFeeTitle}
              </h2>

              <p className="text-xs text-text-muted">
                {t.scanQrToPay}
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-primary/20 bg-parchment p-5 text-center">

            {/* Account Holder Name */}
            <div className="mb-4 rounded-xl bg-white/70 px-4 py-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                Account Name
              </p>

              <p className="mt-1 text-base font-black text-text-body">
                BHERULAL VERMA
              </p>
            </div>

            <p className="font-extrabold text-text-body">
              {t.amountToPay}
            </p>

            <p className="mt-1 text-3xl font-black text-primary">
              ₹ 500
            </p>



            <div className="mx-auto mt-4 w-fit rounded-2xl bg-white p-2 shadow-xs">
              <img
                src="/QR-Code.jpeg"
                alt="Payment QR"
                className="h-52 w-52 object-contain"
                crossOrigin="anonymous"
              />
            </div>

            <p className="mt-2 text-xs leading-5 text-text-muted">
              {t.scanQrToPay}
            </p>
          </div>

          {/* Conditional Payment Action / Status Box */}
          {isPaid ? (
            <div className="mt-5 rounded-2xl border border-emerald-300 bg-emerald-50/80 p-4 text-left">
              <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-sm">
                <CheckCircle2 size={18} className="text-emerald-600" />
                {language === 'hi' ? 'भुगतान सत्यापित' : 'Payment Verified'}
              </div>
              <p className="text-xs text-emerald-700 mt-1.5 leading-relaxed">
                {language === 'hi' ? 'सुपर एडमिन द्वारा आपके बैंक लेनदेन का सत्यापन कर दिया गया है। आपका प्रमाण-पत्र पूर्णतः अधिकृत है और आप इसे नीचे दिए गए बटन से डाउनलोड कर सकते हैं।' : 'Your payment has been verified by the Super Admin. Your official certificate is unlocked and ready for download.'}
              </p>
            </div>
          ) : isPending ? (
            <div className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-left space-y-2">
              <div className="flex items-center gap-2 text-amber-900 font-extrabold text-sm">
                <Clock size={18} className="text-amber-600 animate-spin" />
                {language === 'hi' ? 'सत्यापन लंबित' : 'Verification Pending'}
              </div>
              <p className="text-xs text-amber-800 leading-relaxed">
                {language === 'hi' ? 'आपने शुल्क भुगतान दर्ज कर दिया है। सुपर एडमिन बैंक खाता विवरण से मिलान करके इसे सत्यापित करेंगे। सत्यापन पूर्ण होते ही प्रमाण-पत्र अनलॉक हो जाएगा।' : 'Payment proof submitted. Super Admin will verify against bank records, after which your certificate will unlock.'}
              </p>
              <div className="rounded-lg bg-white/70 p-2 text-[11px] text-slate-600 border border-amber-200">
                {language === 'hi' ? 'बैंक में प्रेषित राशि:' : 'Amount Transferred:'} <strong>₹500</strong>
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-3.5">
              <div className="text-left">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {language === 'hi' ? 'UTR / लेन-देन संदर्भ संख्या' : 'UTR / Transaction Reference Number'}
                </label>
                <input
                  type="text"
                  maxLength={35}
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(sanitizeAlphanumeric(e.target.value.toUpperCase(), 35))}
                  placeholder={language === 'hi' ? 'उदा. 423589123456 या Ref No.' : 'e.g. 423589123456 or Ref No.'}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  {language === 'hi' ? 'QR कोड स्कैन करने के बाद आपके UPI ऐप (PhonePe/GPay/Paytm) में दिखने वाला UTR नंबर दर्ज करें।' : 'Enter the UTR reference number generated after completing payment in your UPI app.'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCompletePayment}
                disabled={submittingPayment}
                className="w-full rounded-xl bg-primary px-4 py-3 font-black text-white hover:bg-primary-hover shadow-md transition active:scale-98 disabled:opacity-50"
              >
                {t.iHavePaid}
              </button>
            </div>
          )}

          <p className="mt-4 text-center text-[11px] leading-5 text-slate-400">
            {t.demoPaymentNote}
          </p>
        </aside>

        {/* Certificate Display Main */}
        <main className="min-w-0 space-y-5">
          {/* ================= HEADER ================= */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h3 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                {t.certificateTitle}
              </h3>

              <p className="mt-1 text-xs sm:text-sm text-slate-500">
                {t.certificateSubtitle}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {/* Full View */}
              <button
                onClick={() => setFullView(!fullView)}
                className="hidden sm:inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:border-primary/30 hover:bg-slate-50"
              >
                {fullView ? (
                  <Minimize2 size={15} />
                ) : (
                  <Maximize2 size={15} />
                )}

                <span>
                  {fullView ? (language === 'hi' ? 'सामान्य दृश्य' : 'Fit Screen') : (language === 'hi' ? 'बड़ा दृश्य' : 'Full HD Size')}
                </span>
              </button>

              {/* Payment Status */}
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-black ${
                  isPaid
                    ? "bg-emerald-100 text-emerald-700"
                    : isPending
                    ? "bg-amber-100 text-amber-700"
                    : "bg-rose-100 text-rose-700"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isPaid ? "bg-emerald-500" : isPending ? "bg-amber-500" : "bg-rose-500"
                  }`}
                />

                {isPaid ? t.paid : isPending ? (language === 'hi' ? 'सत्यापन लंबित' : 'Pending Verification') : t.paymentPending}
              </span>
            </div>
          </div>

          {/* ================= CERTIFICATE PREVIEW ================= */}
          <div
            className={`relative overflow-hidden rounded-[1.5rem] border border-slate-200 bg-slate-100 ${fullView
                ? "p-2 sm:p-4 lg:p-6"
                : "p-2 sm:p-4"
              }`}
          >
            {/* Preview Header */}
            <div className="mb-3 flex items-center justify-between px-1 sm:px-2">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">
                  Certificate Preview
                </p>

                <p className="mt-0.5 hidden text-[11px] text-slate-400 sm:block">
                  Official certificate
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="sm:hidden inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2 py-1 text-[10px] font-bold text-teal-800 border border-teal-200">
                  👆 स्क्रॉल / पैन करके देखें
                </span>
                <div className="rounded-lg bg-white px-2.5 py-1.5 text-[10px] font-bold text-slate-500 shadow-sm">
                  A4 Landscape
                </div>
              </div>
            </div>

            {/* Certificate Frame with responsive horizontal scroll wrapper */}
            <div className="relative w-full overflow-x-auto rounded-xl bg-slate-200/70 p-1.5 sm:p-3 pb-4">
              <div
                className={`relative mx-auto transition-all duration-500 ${fullView
                    ? "w-full min-w-[850px] max-w-[1123px]"
                    : "w-full min-w-[750px] max-w-[1000px]"
                  }`}
              >
                {/* Actual Certificate */}
                <CertificateCard
                  certificateRef={certificateRef}
                  data={certData}
                  t={t}
                />
              </div>
            </div>
          </div>

          {/* ================= DOWNLOAD ================= */}
          <button
            disabled={!canDownloadCertificate || downloading}
            onClick={downloadCertificate}
            className={`group flex w-full items-center justify-center gap-2.5 rounded-2xl px-5 py-3.5 sm:py-4 text-sm sm:text-base font-black transition-all duration-200 ${canDownloadCertificate && !downloading
                ? "bg-primary text-white shadow-lg shadow-primary/20 hover:bg-primary-hover hover:shadow-xl hover:-translate-y-0.5"
                : "cursor-not-allowed bg-slate-200 text-slate-400"
              }`}
          >
            {canDownloadCertificate ? (
              <Download
                size={19}
                className="transition-transform group-hover:translate-y-0.5"
              />
            ) : (
              <LockKeyhole size={18} />
            )}

            {downloading
              ? t.downloading
              : canDownloadCertificate
                ? t.downloadCertificate
                : isPaid && !isFullyVerified
                  ? (language === 'hi'
                      ? 'तहसील / जिला / सुपर एडमिन सत्यापन लंबित है'
                      : 'Awaiting Tehsil / District / Super Admin Verification')
                  : isPending
                    ? 'सत्यापन लंबित - प्रमाण-पत्र लॉक है'
                    : t.downloadLocked}
          </button>

          <div className="text-center">
            <button
              type="button"
              onClick={() => navigate('/certificate')}
              className="text-xs font-extrabold text-primary hover:underline"
            >
              {language === 'hi'
                ? 'मोबाइल नंबर से सत्यापन स्थिति (तहसील → जिला → सुपर एडमिन) जांचें →'
                : 'Track Tehsil → District → Super Admin verification status by mobile →'}
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}
