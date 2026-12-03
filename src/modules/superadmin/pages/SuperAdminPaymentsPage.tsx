import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, XCircle, Check, X } from 'lucide-react';
import { paymentApi, type PaymentRecord } from '../../../api/payment.api';
import { LoadingState } from '../../../components/common/LoadingState';
import { EmptyState } from '../../../components/common/EmptyState';
import { useLanguage } from '../../../contexts/LanguageContext';
import { showAlert } from '../../../utils/alert';

export const SuperAdminPaymentsPage: React.FC = () => {
  const { t } = useLanguage();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPayments = () => {
    setLoading(true);
    paymentApi.getPayments().then((res) => {
      setPayments(res);
      setLoading(false);
    });
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  const handleVerifyPayment = async (p: PaymentRecord) => {
    const confirmed = await showAlert.confirm(
      t.verifyPayment,
      `क्या आप सदस्य "${p.userName}" का ₹${p.amount} का भुगतान सत्यापित करना चाहते हैं?`,
      t.confirm,
      t.cancel,
    );

    if (!confirmed) return;

    try {
      showAlert.loading(t.saving, t.loading);
      await paymentApi.verifyPayment(p.id, 'VERIFIED');
      showAlert.close();
      await showAlert.success(
        t.verified,
        `सदस्य "${p.userName}" का भुगतान सत्यापित हो गया है।`,
      );
      fetchPayments();
    } catch (err: any) {
      showAlert.close();
      await showAlert.error(
        t.errorOccurred,
        err?.response?.data?.message || 'भुगतान सत्यापित करने में समस्या आई।',
      );
    }
  };

  const handleRejectPayment = async (p: PaymentRecord) => {
    const confirmed = await showAlert.confirm(
      t.rejectPayment,
      `क्या आप सदस्य "${p.userName}" का ₹${p.amount} का भुगतान अस्वीकार करना चाहते हैं?`,
      t.confirm,
      t.cancel,
    );

    if (!confirmed) return;

    try {
      showAlert.loading(t.saving, t.loading);
      await paymentApi.verifyPayment(p.id, 'REJECTED');
      showAlert.close();
      await showAlert.warning(
        t.rejected,
        `सदस्य "${p.userName}" का भुगतान अस्वीकार कर दिया गया है।`,
      );
      fetchPayments();
    } catch (err: any) {
      showAlert.close();
      await showAlert.error(
        t.errorOccurred,
        err?.response?.data?.message || 'स्थिति अपडेट करने में समस्या आई।',
      );
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">{t.payments}</h2>
          <p className="text-xs text-slate-500">{t.superAdminPaymentsSubtitle}</p>
        </div>
      </div>

      {payments.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-xs font-extrabold uppercase text-slate-800 border-b border-slate-300">
                <tr>
                  <th className="p-4">{t.txnRef}</th>
                  <th className="p-4">{t.name}</th>
                  <th className="p-4">{t.method}</th>
                  <th className="p-4">{t.amount}</th>
                  <th className="p-4">{t.timestamp}</th>
                  <th className="p-4">{t.paymentStatus}</th>
                  <th className="p-4 text-right">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {payments.map((p) => {
                  const isVerified = p.verificationStatus === 'VERIFIED' || (p.status === 'SUCCESS' && !p.verificationStatus);
                  const isRejected = p.verificationStatus === 'REJECTED';
                  const isPending = !isVerified && !isRejected;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition">
                      <td className="p-4 font-mono font-bold text-slate-800">{p.transactionRef}</td>
                      <td className="p-4 font-bold text-teal-800">{p.userName}</td>
                      <td className="p-4 text-slate-600">{p.method}</td>
                      <td className="p-4 font-black text-slate-900">₹ {p.amount}</td>
                      <td className="p-4 text-slate-600 text-xs">{p.paymentDate}</td>
                      <td className="p-4">
                        {isVerified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                            <CheckCircle2 size={13} /> {t.verified}
                          </span>
                        )}
                        {isRejected && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800">
                            <XCircle size={13} /> {t.rejected}
                          </span>
                        )}
                        {isPending && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                            <Clock size={13} /> {t.pending}
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          {!isVerified && (
                            <button
                              onClick={() => handleVerifyPayment(p)}
                              title={t.verifyPayment}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 transition"
                            >
                              <Check size={14} />
                              {t.verifyPayment}
                            </button>
                          )}
                          {!isRejected && (
                            <button
                              onClick={() => handleRejectPayment(p)}
                              title={t.rejectPayment}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition"
                            >
                              <X size={14} />
                              {t.rejectPayment}
                            </button>
                          )}
                          {isVerified && (
                            <span className="text-xs font-bold text-emerald-600">{t.verified} ✓</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
