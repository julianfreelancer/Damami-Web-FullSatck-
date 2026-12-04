import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, XCircle, Check, X } from 'lucide-react';
import { paymentApi, type PaymentRecord } from '../../../api/payment.api';
import { LoadingState } from '../../../components/common/LoadingState';
import { EmptyState } from '../../../components/common/EmptyState';
import {
  ACTIONS_TD_CLASS,
  StatusPill,
  TABLE_CARD_CLASS,
  TABLE_CLASS,
  TBODY_CLASS,
  TD_CLASS,
  THEAD_CLASS,
  TH_CLASS,
  TR_CLASS,
} from '../../../components/common/TablePrimitives';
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
        <div className={TABLE_CARD_CLASS}>
          <div className="overflow-x-auto">
            <table className={TABLE_CLASS}>
              <thead className={THEAD_CLASS}>
                <tr>
                  <th className={TH_CLASS}>{t.txnRef}</th>
                  <th className={TH_CLASS}>{t.name}</th>
                  <th className={TH_CLASS}>{t.method}</th>
                  <th className={TH_CLASS}>{t.amount}</th>
                  <th className={TH_CLASS}>{t.timestamp}</th>
                  <th className={TH_CLASS}>{t.paymentStatus}</th>
                  <th className={`${TH_CLASS} text-right`}>{t.actions}</th>
                </tr>
              </thead>
              <tbody className={TBODY_CLASS}>
                {payments.map((p) => {
                  const isVerified = p.verificationStatus === 'VERIFIED' || (p.status === 'SUCCESS' && !p.verificationStatus);
                  const isRejected = p.verificationStatus === 'REJECTED';
                  const isPending = !isVerified && !isRejected;

                  return (
                    <tr key={p.id} className={TR_CLASS}>
                      <td className={`${TD_CLASS} font-mono text-xs font-bold text-slate-800 whitespace-nowrap`}>{p.transactionRef}</td>
                      <td className={`${TD_CLASS} font-bold text-teal-800 whitespace-nowrap`}>{p.userName}</td>
                      <td className={`${TD_CLASS} text-slate-600 text-xs whitespace-nowrap`}>{p.method}</td>
                      <td className={`${TD_CLASS} font-black text-slate-900 whitespace-nowrap`}>₹ {p.amount}</td>
                      <td className={`${TD_CLASS} text-slate-600 text-xs whitespace-nowrap`}>{p.paymentDate}</td>
                      <td className={`${TD_CLASS} whitespace-nowrap`}>
                        {isVerified && (
                          <StatusPill tone="emerald" icon={<CheckCircle2 size={13} />}>
                            {t.verified}
                          </StatusPill>
                        )}
                        {isRejected && (
                          <StatusPill tone="rose" icon={<XCircle size={13} />}>
                            {t.rejected}
                          </StatusPill>
                        )}
                        {isPending && (
                          <StatusPill tone="amber" icon={<Clock size={13} />}>
                            {t.pending}
                          </StatusPill>
                        )}
                      </td>
                      <td className={ACTIONS_TD_CLASS}>
                        <div className="inline-flex items-center justify-end gap-2">
                          {!isVerified && (
                            <button
                              type="button"
                              onClick={() => handleVerifyPayment(p)}
                              title={t.verifyPayment}
                              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 transition"
                            >
                              <Check size={14} />
                              {t.verifyPayment}
                            </button>
                          )}
                          {!isRejected && (
                            <button
                              type="button"
                              onClick={() => handleRejectPayment(p)}
                              title={t.rejectPayment}
                              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition"
                            >
                              <X size={14} />
                              {t.rejectPayment}
                            </button>
                          )}
                          {isVerified && (
                            <StatusPill tone="emerald">{t.verified} ✓</StatusPill>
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
