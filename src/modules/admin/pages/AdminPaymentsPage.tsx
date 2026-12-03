import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Shield,
  Search,
  Filter,
  IndianRupee,
} from 'lucide-react';
import { LoadingState } from '../../../components/common/LoadingState';
import { EmptyState } from '../../../components/common/EmptyState';
import { useLanguage } from '../../../contexts/LanguageContext';
import { adminApi } from '../../../api/admin.api';
import type { PaymentRecord } from '../../../api/payment.api';

export const AdminPaymentsPage: React.FC = () => {
  const { t } = useLanguage();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    adminApi.getPayments().then((res) => {
      setPayments(res || []);
      setLoading(false);
    });
  }, []);

  if (loading) return <LoadingState />;

  const filteredPayments = payments.filter((p) => {
    const matchesSearch =
      !search ||
      p.userName?.toLowerCase().includes(search.toLowerCase()) ||
      p.transactionRef?.toLowerCase().includes(search.toLowerCase()) ||
      p.regId?.toLowerCase().includes(search.toLowerCase());

    const isVerified =
      p.verificationStatus === 'VERIFIED' ||
      (p.status === 'SUCCESS' && !p.verificationStatus);
    const isRejected = p.verificationStatus === 'REJECTED';
    const isPending = !isVerified && !isRejected;

    let matchesStatus = true;
    if (statusFilter === 'VERIFIED') matchesStatus = isVerified;
    if (statusFilter === 'PENDING') matchesStatus = isPending;
    if (statusFilter === 'REJECTED') matchesStatus = isRejected;

    return matchesSearch && matchesStatus;
  });

  const verifiedTotal = payments
    .filter(
      (p) =>
        p.verificationStatus === 'VERIFIED' ||
        (p.status === 'SUCCESS' && !p.verificationStatus)
    )
    .reduce((sum, p) => sum + p.amount, 0);

  const pendingCount = payments.filter(
    (p) =>
      p.verificationStatus === 'PENDING' ||
      (!p.verificationStatus && p.status === 'PENDING')
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">{t.payments}</h2>
          <p className="text-xs text-slate-500">{t.adminPaymentsSubtitle}</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-sky-50 border border-sky-200 px-3 py-1.5 text-xs font-bold text-sky-800">
          <Shield size={14} />
          <span>{t.readOnlyAdmin}</span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs flex items-center gap-4">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
            <IndianRupee size={24} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400">{t.totalRevenue}</p>
            <p className="text-2xl font-black text-slate-900">
              ₹ {verifiedTotal.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs flex items-center gap-4">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-700">
            <Clock size={24} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400">{t.verificationPending}</p>
            <p className="text-2xl font-black text-slate-900">{pendingCount}</p>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs flex items-center gap-4">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-50 text-teal-700">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400">{t.reports}</p>
            <p className="text-2xl font-black text-slate-900">{payments.length}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholderPayments}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-xs font-semibold text-slate-800 outline-none focus:border-teal-600 focus:bg-white"
            />
          </div>

          <div className="w-full sm:w-auto flex items-center gap-2">
            <Filter size={15} className="text-slate-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-teal-600 focus:bg-white"
            >
              <option value="ALL">{t.allStatuses}</option>
              <option value="VERIFIED">{t.verified}</option>
              <option value="PENDING">{t.pending}</option>
              <option value="REJECTED">{t.rejected}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      {filteredPayments.length === 0 ? (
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
                  <th className="p-4">{t.date}</th>
                  <th className="p-4 text-right">{t.paymentStatus}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredPayments.map((p, idx) => {
                  const isVerified =
                    p.verificationStatus === 'VERIFIED' ||
                    p.paymentStatus === 'paid' ||
                    (p.status === 'SUCCESS' && !p.verificationStatus);
                  const isRejected = p.verificationStatus === 'REJECTED';
                  const isPending = !isVerified && !isRejected;

                  return (
                    <tr key={p.id || p.transactionRef || idx} className="hover:bg-slate-50/70 transition">
                      <td className="p-4 font-mono font-bold text-slate-800 text-xs">
                        {p.transactionRef || p.regId || '-'}
                      </td>
                      <td className="p-4 font-bold text-teal-800">{p.userName || '-'}</td>
                      <td className="p-4 text-slate-600 text-xs">{p.method || 'UPI / QR'}</td>
                      <td className="p-4 font-black text-slate-900">₹ {p.amount || 500}</td>
                      <td className="p-4 text-slate-500 text-xs">{p.paymentDate || '-'}</td>
                      <td className="p-4 text-right">
                        {isVerified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 border border-emerald-200">
                            <CheckCircle2 size={13} /> {t.verified}
                          </span>
                        )}
                        {isRejected && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800 border border-rose-200">
                            <XCircle size={13} /> {t.rejected}
                          </span>
                        )}
                        {isPending && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 border border-amber-200">
                            <Clock size={13} /> {t.pending}
                          </span>
                        )}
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
