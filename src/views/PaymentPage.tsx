import { useRef, useState, useEffect } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Download,
  FileCheck2,
  History,
  Info,
  LockKeyhole,
  Maximize2,
  Minimize2,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Share2,
  UserCheck,
} from "lucide-react";
import { useNavigate } from "@/lib/router";
import { useLanguage } from "../contexts/LanguageContext";
import { useAuth } from "../contexts/AuthContext";
import { userApi } from "../api/user.api";
import { showAlert } from "../utils/alert";
import type { UserRecord } from "../types/user.types";
import { sanitizeAlphanumeric } from "../utils/sanitize";
import { paymentUtrSchema } from "../schemas/user.schema";
import { CertificateCard } from "../components/certificate/CertificateCard";
import { ResponsiveCertificateScaler } from "../components/certificate/ResponsiveCertificateScaler";
import { buildCertificateData, executeCertificateDownload } from "../utils/certificateDownload";

interface RecentSearchEntry {
  id: string;
  name: string;
  regId: string;
}

const RECENT_SEARCHES_KEY = "recent_certificate_searches";

export default function PaymentPage() {
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const { user } = useAuth();
  const isHi = language === "hi";

  const [downloading, setDownloading] = useState(false);
  const [userData, setUserData] = useState<UserRecord | null>(null);
  const [fullView, setFullView] = useState(false);
  const [utrNumber, setUtrNumber] = useState("");
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [recentSearches, setRecentSearches] = useState<RecentSearchEntry[]>([]);
  const [showHistoryPanel, setShowHistoryPanel] = useState(false);
  const [mobileQrExpanded, setMobileQrExpanded] = useState(false);

  const certificateRef = useRef<HTMLDivElement>(null);

  const pushRecentSearch = (record: Partial<UserRecord> | null | undefined) => {
    if (!record?.name && !record?.regId) return;
    const entry: RecentSearchEntry = {
      id: record.id || record.regId || record.name || String(Date.now()),
      name: record.name || "Member",
      regId: record.regId || "N/A",
    };
    setRecentSearches((prev) => {
      const filtered = prev.filter(
        (item) => !(item.id === entry.id && item.regId === entry.regId),
      );
      const next = [entry, ...filtered].slice(0, 5);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota issues
      }
      return next;
    });
  };

  const fetchUserData = () => {
    // 1. Try to load from localStorage first (for public applicant)
    const localRaw = localStorage.getItem("current_applicant_record");
    let localApplicant: UserRecord | null = null;
    if (localRaw) {
      try {
        localApplicant = JSON.parse(localRaw);
      } catch {
        // ignore
      }
    }

    const hasToken = Boolean(localStorage.getItem("auth_token"));
    const targetId = localApplicant?.id || localApplicant?.regId || user?.id;

    if (hasToken && targetId) {
      userApi.getCurrentUser(targetId).then((res) => {
        if (res) {
          setUserData(res);
          localStorage.setItem("current_applicant_record", JSON.stringify(res));
          pushRecentSearch(res);
        } else if (localApplicant) {
          setUserData(localApplicant);
          pushRecentSearch(localApplicant);
        }
      });
    } else if (localApplicant?.regId) {
      setUserData(localApplicant);
      pushRecentSearch(localApplicant);
      userApi.lookupMember(localApplicant.regId).then((results) => {
        if (results && results.length > 0) {
          const matched = results.find((r) => r.id === localApplicant?.id) || results[0];
          setUserData(matched);
          localStorage.setItem("current_applicant_record", JSON.stringify(matched));
          pushRecentSearch(matched);
        }
      });
    } else if (localApplicant) {
      setUserData(localApplicant);
      pushRecentSearch(localApplicant);
    }
  };

  useEffect(() => {
    try {
      const savedHistory = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (savedHistory) {
        const parsed = JSON.parse(savedHistory);
        if (Array.isArray(parsed)) setRecentSearches(parsed);
      }
    } catch {
      // ignore
    }
    fetchUserData();
    const handleApplicantUpdate = () => fetchUserData();
    window.addEventListener("applicant-record-updated", handleApplicantUpdate);
    return () => {
      window.removeEventListener("applicant-record-updated", handleApplicantUpdate);
    };
  }, [user]);

  const isPaid = userData?.paymentStatus === "paid";
  const isPending = userData?.paymentStatus === "pending";
  const isFullyVerified =
    !userData?.verificationStage || userData.verificationStage === "VERIFIED";
  const canDownloadCertificate = isPaid && isFullyVerified;

  const certData = buildCertificateData({
    ...userData,
    name: userData?.name || user?.name || "",
    place: userData?.place || userData?.village || "",
  });

  const handleCompletePayment = async () => {
    // Validate UTR / Transaction ID using Zod schema
    const utrValidation = paymentUtrSchema.safeParse(utrNumber);
    if (!utrValidation.success) {
      showAlert.warning(
        "अमान्य UTR नंबर (Invalid Transaction ID)",
        utrValidation.error.issues[0]?.message || "कृपया मान्य UTR नंबर दर्ज करें।",
      );
      return;
    }

    const confirmed = await showAlert.confirm(
      "भुगतान की पुष्टि करें (Confirm Payment)",
      "क्या आपने दिए गए QR कोड को स्कैन करके ₹500 का शुल्क भुगतान कर दिया है? आपका संदर्भ सुपर एडमिन को बैंक खाता विवरण (Bank Statement) से सत्यापन हेतु प्रेषित किया जाएगा।",
      "हाँ, भुगतान कर दिया है",
      "रद्द करें",
    );

    if (!confirmed) return;

    setSubmittingPayment(true);
    try {
      showAlert.loading("भुगतान दर्ज किया जा रहा है...", "कृपया प्रतीक्षा करें");
      await userApi.submitPaymentProof({
        transactionRef: utrNumber,
        userId: userData?.id,
        regId: userData?.regId,
      });
      showAlert.close();
      await showAlert.success(
        "भुगतान अनुरोध दर्ज हुआ (Payment Submitted)!",
        "आपका भुगतान संदर्भ सफलतापूर्ण दर्ज कर लिया गया है। सुपर एडमिन बैंक खाता विवरण (Bank Statement) से मिलान करके आपके भुगतान को सत्यापित करेंगे। सत्यापन पूर्ण होते ही आपका प्रमाण-पत्र सक्रिय और डाउनलोड के लिए उपलब्ध हो जाएगा।",
      );
      fetchUserData();
    } catch (err: any) {
      showAlert.close();
      await showAlert.error(
        "त्रुटि (Error)",
        err?.response?.data?.message || "भुगतान विवरण दर्ज करने में विफल।",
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

  const handlePrintCertificate = () => {
    if (!canDownloadCertificate) {
      showAlert.warning(
        isHi ? "प्रिंट लॉक है" : "Print Locked",
        isHi
          ? "सत्यापन और ₹500 शुल्क भुगतान पूर्ण होने के बाद प्रमाण-पत्र प्रिंट किया जा सकेगा।"
          : "Printing unlocks after verification and ₹500 fee payment.",
      );
      return;
    }
    window.print();
  };

  const handleShareCertificate = async () => {
    const shareTitle = t.certificateTitle;
    const shareText = isHi
      ? `${t.appTitle} - ${certData.name || "सदस्य"} (पंजीयन क्र.: ${certData.registration})`
      : `${t.appTitle} - ${certData.name || "Member"} (Reg ID: ${certData.registration})`;
    const shareUrl = typeof window !== "undefined" ? window.location.href : "";

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        return;
      } catch {
        // fallback to clipboard if user cancels or native share fails
      }
    }

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
        showAlert.success(
          isHi ? "विवरण कॉपी किया गया" : "Details Copied",
          isHi
            ? "प्रमाण-पत्र का विवरण और लिंक क्लिपबोर्ड पर कॉपी हो गया है।"
            : "Certificate details and link copied to clipboard.",
        );
      }
    } catch {
      showAlert.success(shareTitle, shareText);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      showAlert.warning(
        "अपूर्ण जानकारी",
        "कृपया पंजीकरण क्रमांक (RegId), मोबाइल नंबर या नाम दर्ज करें।",
      );
      return;
    }

    setIsSearching(true);
    try {
      const results = await userApi.lookupMember(searchQuery.trim());
      setSearchResults(results);
      if (results.length === 1) {
        const single = results[0];
        const hasToken = Boolean(localStorage.getItem("auth_token"));
        const full = hasToken
          ? (await userApi.getCurrentUser(single.id)) || (single as UserRecord)
          : (single as UserRecord);
        if (full) {
          setUserData(full);
          localStorage.setItem("current_applicant_record", JSON.stringify(full));
          pushRecentSearch(full);
          setShowHistoryPanel(false);
          showAlert.success("रिकॉर्ड मिल गया", `${full.name} का पंजीयन रिकॉर्ड लोड हो गया है।`);
        }
      } else if (results.length === 0) {
        showAlert.warning(
          "कोई रिकॉर्ड नहीं मिला",
          "दर्ज किए गए विवरण के साथ कोई पंजीकृत सदस्य नहीं मिला। कृपया जांच कर पुनः प्रयास करें।",
        );
      }
    } catch {
      showAlert.error("त्रुटि", "सर्च करने में समस्या हुई। कृपया पुनः प्रयास करें।");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectMember = async (member: any) => {
    try {
      showAlert.loading("विवरण लोड हो रहा है...", "कृपया प्रतीक्षा करें");
      const hasToken = Boolean(localStorage.getItem("auth_token"));
      const full = hasToken
        ? (await userApi.getCurrentUser(member.id)) || (member as UserRecord)
        : (member as UserRecord);
      showAlert.close();
      if (full) {
        setUserData(full);
        localStorage.setItem("current_applicant_record", JSON.stringify(full));
        pushRecentSearch(full);
        setSearchResults([]);
        setShowHistoryPanel(false);
        showAlert.success("रिकॉर्ड लोड हुआ", `${full.name} का पंजीयन विवरण लोड कर लिया गया है।`);
      }
    } catch {
      showAlert.close();
      showAlert.error("त्रुटि", "विवरण लोड नहीं हो सका");
    }
  };

  const handleQuickLookupRecent = async (entry: RecentSearchEntry) => {
    const query = entry.regId && entry.regId !== "N/A" ? entry.regId : entry.name;
    setSearchQuery(query);
    setIsSearching(true);
    try {
      const results = await userApi.lookupMember(query);
      if (results.length > 0) {
        const matched = results.find((r) => r.id === entry.id) || results[0];
        await handleSelectMember(matched);
      } else {
        setShowHistoryPanel(false);
      }
    } catch {
      setShowHistoryPanel(false);
    } finally {
      setIsSearching(false);
    }
  };

  const latestRecent = userData
    ? { name: userData.name, regId: userData.regId || "N/A" }
    : recentSearches[0] || null;

  const showMobileFullPayment = !isPaid || mobileQrExpanded;

  return (
    <div className="space-y-5 pb-6">
      {/* ================= TOP SEARCH HERO CARD ================= */}
      <section className="no-print overflow-hidden rounded-2xl sm:rounded-3xl border border-primary/20 shadow-xl">
        {/* Main Primary Search Strip */}
        <div
          className="px-4 py-4 sm:px-6 sm:py-5 text-white"
          style={{
            background: "linear-gradient(95deg, #0b3c49 0%, #0f4c5c 52%, #244755 100%)",
          }}
        >
          <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:gap-5">
            {/* Title Block */}
            <div className="flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/15 text-white shadow-inner">
                  <FileCheck2 size={22} />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-black leading-snug text-white">
                    {isHi ? "अपना प्रमाण पत्र खोजें व सत्यापित करें" : "Find & Verify Your Certificate"}
                  </h2>
                  <p className="hidden sm:block text-[11px] font-medium text-white/80">
                    {isHi
                      ? "RegId, 10-अंकीय मोबाइल नंबर या सदस्य नाम दर्ज करें"
                      : "Search by Reg ID, 10-digit mobile number, or member name"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate("/form")}
                className="inline-flex lg:hidden items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-white/20 transition"
              >
                <ArrowLeft size={13} />
                <span>{isHi ? "फॉर्म" : "Form"}</span>
              </button>
            </div>

            {/* Search Input + Unified Search CTA Button */}
            <form onSubmit={handleSearch} className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  size={17}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    isHi
                      ? "पंजीकरण क्रमांक (जैसे: DS-2026-0001), मोबाइल या नाम दर्ज करें..."
                      : "Enter Reg ID, 10-digit mobile, or member name..."
                  }
                  className="w-full rounded-full border border-white/30 bg-white/95 py-2.5 sm:py-3 pl-11 pr-4 text-xs sm:text-sm font-semibold text-slate-900 shadow-inner outline-none placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-white/25 transition"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="submit"
                  disabled={isSearching}
                  className="flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-full bg-parchment hover:bg-white px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-black text-primary shadow-md transition active:scale-[0.99] disabled:opacity-50"
                >
                  <Search size={16} strokeWidth={2.5} />
                  <span>
                    {isSearching
                      ? isHi
                        ? "खोज रहे हैं..."
                        : "Searching..."
                      : isHi
                        ? "खोजें"
                        : "Search"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate("/form")}
                  className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition"
                >
                  <ArrowLeft size={14} />
                  <span>{t.backToFormBtn}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Multiple Search Results Selector */}
          {searchResults.length > 1 ? (
            <div className="mt-4 rounded-2xl border border-white/20 bg-white/10 p-3.5 backdrop-blur-md">
              <p className="mb-2 text-xs font-bold text-amber-200">
                {searchResults.length}{" "}
                {isHi
                  ? "रिकॉर्ड मिले — कृपया अपना नाम चुनें:"
                  : "records found — please select your name:"}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {searchResults.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectMember(m)}
                    className="flex items-center justify-between rounded-xl bg-white/95 p-3 text-left text-slate-900 shadow-sm transition hover:bg-white"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate text-xs font-extrabold text-slate-900">
                        {m.name} {m.fatherName ? `(${t.fatherName}: ${m.fatherName})` : ""}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        RegId: <span className="font-mono font-bold text-teal-700">{m.regId || "N/A"}</span> •{" "}
                        {t.villageLabel}: {m.village || "N/A"}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                        m.paymentStatus === "paid"
                          ? "bg-emerald-100 text-emerald-800"
                          : m.paymentStatus === "pending"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {m.paymentStatus === "paid"
                        ? t.paid
                        : m.paymentStatus === "pending"
                          ? t.pending
                          : t.unpaid}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Bottom Dark Primary Recent Search / Active Member Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0b3c49] px-4 py-2.5 sm:px-6 text-xs text-white/90">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <BadgeCheck size={16} className="shrink-0 text-white" />
            {latestRecent ? (
              <span className="truncate">
                <span className="text-white/75">
                  {userData
                    ? isHi
                      ? "हाल ही में खोजा गया :"
                      : "Active / Recent :"
                    : isHi
                      ? "पिछली खोज :"
                      : "Last Searched :"}
                </span>{" "}
                <strong className="font-extrabold text-white">{latestRecent.name}</strong>
                <span className="mx-2 text-white/35">|</span>
                <span className="text-white/75">
                  {isHi ? "पंजीकरण क्रमांक :" : "Reg ID :"}
                </span>{" "}
                <strong className="font-mono font-extrabold text-white">
                  {latestRecent.regId}
                </strong>
                {userData && (
                  <>
                    <span className="mx-2 text-teal-300/40 hidden sm:inline">|</span>
                    <span
                      className={`ml-2 sm:ml-0 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-black ${
                        isPaid
                          ? "bg-emerald-400/20 text-emerald-200"
                          : isPending
                            ? "bg-amber-400/20 text-amber-200"
                            : "bg-rose-400/20 text-rose-200"
                      }`}
                    >
                      {isPaid
                        ? t.paid
                        : isPending
                          ? isHi
                            ? "सत्यापन समीक्षाधीन"
                            : "Verification Pending"
                          : t.unpaid}
                    </span>
                  </>
                )}
              </span>
            ) : (
              <span className="text-teal-100/80">
                {isHi
                  ? "प्रमाण-पत्र देखने या शुल्क भुगतान करने के लिए ऊपर पंजीकरण क्रमांक, मोबाइल नंबर या नाम खोजें।"
                  : "Search by Reg ID, mobile number, or name above to view certificate or complete fee payment."}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {userData && (
              <button
                type="button"
                onClick={() => {
                  setUserData(null);
                  localStorage.removeItem("current_applicant_record");
                  setSearchResults([]);
                  setSearchQuery("");
                }}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-200 hover:text-white underline transition"
              >
                <RefreshCw size={12} />
                <span>{isHi ? "दूसरा सदस्य खोजें" : "Search Another"}</span>
              </button>
            )}

            {recentSearches.length > 0 && (
              <button
                type="button"
                onClick={() => setShowHistoryPanel((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-white hover:text-white/80 underline underline-offset-2 transition"
              >
                <History size={13} />
                <span>{isHi ? "खोज इतिहास देखें" : "View Search History"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Recent Searches Drawer */}
        {showHistoryPanel && recentSearches.length > 0 && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              {isHi ? "हालिया खोजे गए सदस्य" : "Recent Member Lookups"}
            </p>
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((item) => (
                <button
                  key={`${item.id}-${item.regId}`}
                  type="button"
                  onClick={() => handleQuickLookupRecent(item)}
                  className="inline-flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/10 transition"
                >
                  <UserCheck size={13} />
                  <span>{item.name}</span>
                  <span className="font-mono text-[11px] text-slate-600">({item.regId})</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ================= MAIN TWO-COLUMN CONTENT ================= */}
      <div className="grid gap-5 lg:grid-cols-[330px_minmax(0,1fr)] xl:grid-cols-[350px_minmax(0,1fr)] items-start">
        {/* LEFT PAYMENT SIDEBAR */}
        <aside className="no-print space-y-4">
          <div className="rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xl">
            {/* Sidebar Header + Mobile Compact Summary Trigger */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <span className="hidden lg:inline-flex">
                    <QrCode size={22} />
                  </span>
                  <span className="inline-flex lg:hidden">
                    <Coins size={20} />
                  </span>
                </div>
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-black text-primary leading-tight">
                    {t.paymentFeeTitle}
                  </h2>
                  <p className="text-[11px] sm:text-xs font-medium text-text-muted truncate">
                    {t.scanQrToPay}
                  </p>
                </div>
              </div>

              {isPaid && (
                <button
                  type="button"
                  onClick={() => setMobileQrExpanded((prev) => !prev)}
                  className="inline-flex lg:hidden items-center gap-1 rounded-xl border border-primary/20 bg-primary/5 px-2.5 py-1.5 text-[11px] font-bold text-primary"
                >
                  <QrCode size={13} />
                  <span>{mobileQrExpanded ? (isHi ? "छुपाएं" : "Hide") : "QR"}</span>
                  {mobileQrExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                </button>
              )}
            </div>

            {/* Mobile Compact Summary Strip */}
            <div className="mt-3.5 grid grid-cols-2 overflow-hidden rounded-2xl border border-primary/20 bg-parchment lg:hidden">
              <div className="px-3.5 py-2.5 text-center border-r border-primary/15">
                <p className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                  Account Name
                </p>
                <p className="mt-0.5 text-xs font-black text-text-body truncate">
                  BHERULAL VERMA
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 px-3 py-2.5">
                <div className="text-center">
                  <p className="text-[10px] font-bold text-text-muted">{t.amountToPay}</p>
                  <p className="text-base font-black text-primary leading-tight">₹ 500</p>
                </div>
                {isPaid ? (
                  <CheckCircle2 size={20} className="shrink-0 text-emerald-600" />
                ) : isPending ? (
                  <Clock size={18} className="shrink-0 text-amber-600" />
                ) : (
                  <LockKeyhole size={18} className="shrink-0 text-rose-500" />
                )}
              </div>
            </div>

            {/* Full Payment & QR Card */}
            <div className={`${showMobileFullPayment ? "block" : "hidden lg:block"} mt-4`}>
              <div className="rounded-2xl border border-primary/20 bg-parchment p-4 sm:p-5 text-center">
                {/* Account Holder Name (Desktop) */}
                <div className="hidden lg:block mb-3 rounded-xl bg-white/70 px-4 py-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                    Account Name
                  </p>
                  <p className="mt-0.5 text-base font-black text-text-body">
                    BHERULAL VERMA
                  </p>
                </div>

                {/* Amount Pill Box (Desktop) */}
                <div className="hidden lg:flex mx-auto mb-4 items-center justify-center gap-3 rounded-xl bg-primary/5 px-4 py-2.5 border border-primary/15">
                  <div>
                    <p className="text-[11px] font-bold text-text-body">
                      {t.amountToPay}
                    </p>
                    <p className="text-2xl font-black text-primary leading-tight">
                      ₹ 500
                    </p>
                  </div>
                  {isPaid && (
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-600 text-white shadow-xs">
                      <CheckCircle2 size={16} />
                    </span>
                  )}
                </div>

                {/* QR Code */}
                <div className="mx-auto w-fit rounded-2xl bg-white p-2 shadow-xs">
                  <img
                    src="/QR-Code.jpeg"
                    alt="Payment QR"
                    className="h-44 w-44 sm:h-48 sm:w-48 object-contain"
                    crossOrigin="anonymous"
                  />
                </div>

                <p className="mt-2.5 text-xs leading-5 text-text-muted">
                  {t.scanQrToPay}
                </p>
              </div>

              {/* Conditional Payment Action / Status Box */}
              {isPaid ? (
                <div className="mt-4 rounded-2xl border border-emerald-300 bg-emerald-50/80 p-3.5 text-left">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-emerald-800">
                    <CheckCircle2 size={17} className="shrink-0 text-emerald-600" />
                    <span>{isHi ? "भुगतान सत्यापित" : "Payment Verified"}</span>
                  </div>
                  <p className="mt-1 text-[11px] sm:text-xs leading-relaxed text-emerald-700">
                    {isHi
                      ? "सुपर एडमिन द्वारा आपके बैंक लेनदेन का सत्यापन कर दिया गया है। आपका प्रमाण-पत्र पूर्णतः अधिकृत है और आप इसे डाउनलोड कर सकते हैं।"
                      : "Your payment has been verified by the Super Admin. Your official certificate is unlocked and ready for download."}
                  </p>
                </div>
              ) : isPending ? (
                <div className="mt-4 space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-left">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-amber-900">
                    <Clock size={17} className="shrink-0 text-amber-600 animate-spin" />
                    <span>{isHi ? "सत्यापन लंबित" : "Verification Pending"}</span>
                  </div>
                  <p className="text-[11px] sm:text-xs leading-relaxed text-amber-800">
                    {isHi
                      ? "आपने शुल्क भुगतान दर्ज कर दिया है। सुपर एडमिन बैंक खाता विवरण से मिलान करके इसे सत्यापित करेंगे। सत्यापन पूर्ण होते ही प्रमाण-पत्र अनलॉक हो जाएगा।"
                      : "Payment proof submitted. Super Admin will verify against bank records, after which your certificate will unlock."}
                  </p>
                  <div className="rounded-lg border border-amber-200 bg-white/70 px-2.5 py-1.5 text-[11px] text-slate-600">
                    {isHi ? "बैंक में प्रेषित राशि:" : "Amount Transferred:"} <strong>₹500</strong>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  <div className="text-left">
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {isHi ? "UTR / लेन-देन संदर्भ संख्या" : "UTR / Transaction Reference Number"}
                    </label>
                    <input
                      type="text"
                      maxLength={35}
                      value={utrNumber}
                      onChange={(e) =>
                        setUtrNumber(sanitizeAlphanumeric(e.target.value.toUpperCase(), 35))
                      }
                      placeholder={isHi ? "उदा. 423589123456 या Ref No." : "e.g. 423589123456 or Ref No."}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                    <p className="mt-1 text-[10px] text-slate-400">
                      {isHi
                        ? "QR कोड स्कैन करने के बाद आपके UPI ऐप (PhonePe/GPay/Paytm) में दिखने वाला UTR नंबर दर्ज करें।"
                        : "Enter the UTR reference number generated after completing payment in your UPI app."}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCompletePayment}
                    disabled={submittingPayment}
                    className="w-full rounded-xl bg-primary px-4 py-3 font-black text-white shadow-md transition hover:bg-primary-hover active:scale-98 disabled:opacity-50"
                  >
                    {t.iHavePaid}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Important Notice Card */}
          <div className="hidden lg:block rounded-2xl border border-primary/20 bg-parchment p-4 shadow-2xs">
            <div className="flex items-center gap-2 text-xs font-black text-primary">
              <Info size={16} className="shrink-0 text-primary" />
              <span>{isHi ? "महत्वपूर्ण सूचना" : "Important Notice"}</span>
            </div>
            <p className="mt-1.5 text-[11px] font-medium leading-relaxed text-text-muted">
              {t.demoPaymentNote}
            </p>
          </div>
        </aside>

        {/* RIGHT CERTIFICATE DISPLAY MAIN */}
        <main className="min-w-0 space-y-4">
          <div className="rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm">
            {/* Certificate Header + Toolbar Buttons */}
            <div className="no-print mb-4 flex flex-col gap-3.5 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex items-start sm:items-center gap-3 min-w-0">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <FileCheck2 size={21} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg sm:text-xl font-black tracking-tight text-slate-900">
                      {t.certificateTitle}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black ${
                        isPaid
                          ? "bg-emerald-100 text-emerald-700"
                          : isPending
                            ? "bg-amber-100 text-amber-700"
                            : "bg-rose-100 text-rose-700"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isPaid
                            ? "bg-emerald-500"
                            : isPending
                              ? "bg-amber-500"
                              : "bg-rose-500"
                        }`}
                      />
                      {isPaid
                        ? t.paid
                        : isPending
                          ? isHi
                            ? "सत्यापन लंबित"
                            : "Pending Verification"
                          : t.paymentPending}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {t.certificateSubtitle}
                  </p>
                </div>
              </div>

              {/* Action Buttons Row */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!canDownloadCertificate || downloading}
                  onClick={downloadCertificate}
                  className={`inline-flex flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-black transition ${
                    canDownloadCertificate && !downloading
                      ? "bg-primary text-white shadow-md shadow-primary/20 hover:bg-primary-hover"
                      : "cursor-not-allowed bg-slate-200 text-slate-400"
                  }`}
                >
                  {canDownloadCertificate ? <Download size={15} /> : <LockKeyhole size={15} />}
                  <span>
                    {downloading
                      ? t.downloading
                      : isHi
                        ? "डाउनलोड PDF"
                        : "Download PDF"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintCertificate}
                  className="inline-flex flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-primary/30 hover:bg-slate-50"
                >
                  <Printer size={15} />
                  <span>{isHi ? "प्रिंट करें" : "Print"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShareCertificate}
                  className="inline-flex flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-primary/30 hover:bg-slate-50"
                >
                  <Share2 size={15} />
                  <span>{isHi ? "साझा करें" : "Share"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFullView(!fullView)}
                  title={fullView ? "Fit Screen" : "Full View"}
                  className="hidden sm:inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2.5 text-slate-700 shadow-sm transition hover:border-primary/30 hover:bg-slate-50"
                >
                  {fullView ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                </button>
              </div>
            </div>

            {/* Lock Notice if not yet eligible */}
            {!canDownloadCertificate && (
              <div className="no-print mb-4 flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-800">
                <LockKeyhole size={15} className="shrink-0" />
                <span>
                  {isPaid && !isFullyVerified
                    ? isHi
                      ? "तहसील / जिला / सुपर एडमिन सत्यापन लंबित है"
                      : "Awaiting Tehsil / District / Super Admin Verification"
                    : isPending
                      ? "सत्यापन लंबित - प्रमाण-पत्र लॉक है"
                      : t.downloadLocked}
                </span>
              </div>
            )}

            {/* Certificate Canvas Wrapper */}
            <div className="rounded-[1.5rem] border border-slate-200 bg-slate-100 p-2 sm:p-4">
              <ResponsiveCertificateScaler
                designWidth={900}
                maxWidth={fullView ? 1123 : 1020}
              >
                <CertificateCard
                  certificateRef={certificateRef}
                  data={certData}
                  t={t}
                />
              </ResponsiveCertificateScaler>
            </div>
          </div>

          <div className="no-print text-center pt-1">
            <button
              type="button"
              onClick={() => navigate("/certificate")}
              className="text-xs font-extrabold text-primary hover:underline"
            >
              {isHi
                ? "मोबाइल नंबर से सत्यापन स्थिति (तहसील → जिला → सुपर एडमिन) जांचें →"
                : "Track Tehsil → District → Super Admin verification status by mobile →"}
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}
