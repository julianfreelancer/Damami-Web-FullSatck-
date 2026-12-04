'use client';

import React, { useState } from 'react';
import { useNavigate } from '@/lib/router';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  SearchCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { userApi } from '../api/user.api';
import { useLanguage } from '../contexts/LanguageContext';
import type { UserRecord } from '../types/user.types';
import { sanitizeMobile } from '../utils/sanitize';
import { showAlert } from '../utils/alert';
import { VerificationStageBadge } from '../components/common/VerificationStageBadge';
import { VerificationTimeline } from '../components/common/VerificationTimeline';

export default function StatusLookupPage() {
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const isHi = language === 'hi';

  const [mobile, setMobile] = useState('');
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [matches, setMatches] = useState<UserRecord[]>([]);
  const [selectedMember, setSelectedMember] = useState<UserRecord | null>(null);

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
          ? 'कृपया आवेदन में दर्ज 10 अंकों का मोबाइल नंबर लिखें।'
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
        isHi ? 'कृपया पुनः प्रयास करें।' : 'Unable to check status. Please try again.',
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

  const stage = selectedMember?.verificationStage || 'TEHSIL_PENDING';
  const isVerifiedAll = stage === 'VERIFIED';
  const isRejected = stage === 'REJECTED';
  const isPaid = selectedMember?.paymentStatus === 'paid';

  return (
    <div className="space-y-6 pb-10">
      {/* Back Button */}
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

      {/* Hero Mobile Status Check Card */}
      <div className="rounded-3xl border border-teal-200 bg-gradient-to-r from-[#0f4c5c] via-[#135b6d] to-[#244755] p-6 sm:p-8 text-white shadow-xl">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold text-amber-200 backdrop-blur-md">
            <SearchCheck size={14} />
            {isHi ? 'आवेदन एवं सत्यापन स्थिति ट्रैकर' : 'Application & Verification Status Tracker'}
          </div>

          <h1 className="text-2xl sm:text-3xl font-black">
            {isHi
              ? 'मोबाइल नंबर से आवेदन की स्थिति जांचें'
              : 'Check Application Status by Mobile Number'}
          </h1>

          <p className="text-xs sm:text-sm text-teal-100 leading-relaxed">
            {isHi
              ? 'अपना पंजीकृत 10 अंकों का मोबाइल नंबर दर्ज करें और देखें कि आपका आवेदन तहसील, जिला एवं सुपर एडमिन सत्यापन के किस स्तर पर है।'
              : 'Enter your registered 10-digit mobile number to track your application across Tehsil, District, and Super Admin verification stages.'}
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
              ? `${matches.length} पंजीकृत आवेदन मिले — कृपया अपना नाम चुनें:`
              : `${matches.length} applications found — select your record:`}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {matches.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMember(m)}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left hover:border-teal-600 hover:bg-teal-50/40 transition"
              >
                <div>
                  <p className="text-sm font-extrabold text-slate-900">{m.name}</p>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5">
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
            {isHi ? 'कोई आवेदन नहीं मिला' : 'No Application Found'}
          </h2>
          <p className="mx-auto max-w-md text-xs sm:text-sm font-medium text-rose-700">
            {isHi
              ? 'इस मोबाइल नंबर से कोई आवेदन दर्ज नहीं है। कृपया सही मोबाइल नंबर जांचें या नया सदस्यता आवेदन फॉर्म भरें।'
              : 'No application was found for this mobile number. Please check the number or submit a new membership application.'}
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

      {/* Selected Member Status View */}
      {selectedMember && (
        <div className="space-y-6">
          {/* Summary Card */}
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
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${
                    isPaid
                      ? 'bg-emerald-100 text-emerald-800'
                      : selectedMember.paymentStatus === 'pending'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {isPaid ? t.paid : selectedMember.paymentStatus === 'pending' ? t.pending : t.unpaid}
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

            {/* 4-Step Verification Timeline */}
            <div className="border-t border-slate-100 pt-5">
              <p className="mb-3 text-xs font-black uppercase tracking-wider text-slate-500">
                {isHi
                  ? 'सत्यापन प्रगति (तहसील → जिला → सुपर एडमिन)'
                  : 'Verification Progress (Tehsil → District → Super Admin)'}
              </p>
              <VerificationTimeline user={selectedMember} />
            </div>
          </div>

          {/* Action / Next Step Banner */}
          {isRejected ? (
            <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-center space-y-2">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-rose-100 text-rose-700">
                <XCircle size={24} />
              </div>
              <h3 className="text-base font-black text-rose-950">
                {isHi ? 'आवेदन अस्वीकृत किया गया' : 'Application Rejected'}
              </h3>
              <p className="mx-auto max-w-lg text-xs sm:text-sm font-semibold text-rose-800">
                {selectedMember.tehsilVerification?.status === 'REJECTED'
                  ? selectedMember.tehsilVerification.remarks
                  : selectedMember.districtVerification?.status === 'REJECTED'
                    ? selectedMember.districtVerification.remarks
                    : selectedMember.superAdminVerification?.remarks ||
                      (isHi
                        ? 'कृपया अधिक जानकारी के लिए संबंधित तहसील/जिला एडमिन से संपर्क करें।'
                        : 'Please contact your Tehsil/District Admin for further details.')}
              </p>
            </div>
          ) : isVerifiedAll && isPaid ? (
            <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-600 text-white">
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <h3 className="text-base font-black text-emerald-950">
                    {isHi ? 'आवेदन पूर्णतः सत्यापित व स्वीकृत है!' : 'Application Fully Verified & Approved!'}
                  </h3>
                  <p className="text-xs font-semibold text-emerald-800">
                    {isHi
                      ? 'तहसील, जिला और सुपर एडमिन सत्यापन तथा शुल्क भुगतान पूर्ण हो चुका है। अब आप प्रमाण-पत्र डाउनलोड कर सकते हैं।'
                      : 'Tehsil, District, and Super Admin verifications along with fee payment are complete. Your certificate is ready.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/certificate')}
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700 transition shrink-0"
              >
                <Award size={16} />
                {isHi ? 'प्रमाण-पत्र डाउनलोड करें' : 'Download Certificate'}
              </button>
            </div>
          ) : (
            <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber-500 text-white">
                  <Clock size={24} />
                </div>
                <div>
                  <h3 className="text-base font-black text-amber-950">
                    {stage === 'TEHSIL_PENDING'
                      ? isHi
                        ? 'तहसील एडमिन सत्यापन प्रक्रियाधीन है'
                        : 'Awaiting Tehsil Admin Verification'
                      : stage === 'DISTRICT_PENDING'
                        ? isHi
                          ? 'जिला एडमिन सत्यापन प्रक्रियाधीन है'
                          : 'Awaiting District Admin Verification'
                        : stage === 'SUPERADMIN_PENDING'
                          ? isHi
                            ? 'सुपर एडमिन अंतिम स्वीकृति प्रक्रियाधीन है'
                            : 'Awaiting Final Super Admin Approval'
                          : isHi
                            ? 'शुल्क भुगतान शेष है'
                            : 'Fee Payment Pending'}
                  </h3>
                  <p className="text-xs font-semibold text-amber-800">
                    {!isPaid
                      ? isHi
                        ? 'सत्यापन के साथ-साथ कृपया ₹500 सदस्यता शुल्क भुगतान भी पूर्ण करें।'
                        : 'You may also complete your ₹500 membership fee payment while verification is in progress.'
                      : isHi
                        ? 'शुल्क भुगतान प्राप्त हो चुका है। सभी स्तरों पर सत्यापन पूर्ण होते ही प्रमाण-पत्र उपलब्ध हो जाएगा।'
                        : 'Fee payment received. Your certificate will unlock once all verification levels are complete.'}
                  </p>
                </div>
              </div>
              {!isPaid && (
                <button
                  type="button"
                  onClick={handleGoToPayment}
                  className="inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-primary-hover transition shrink-0"
                >
                  <CreditCard size={16} />
                  {isHi ? '₹500 भुगतान करें' : 'Proceed to Pay ₹500'}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
