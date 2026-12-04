import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  Search,
  Filter,
  RotateCcw,
  Clock,
  Eye,
  Activity,
  UserCheck,
  CheckCircle2,
  FileCode,
} from 'lucide-react';
import { superAdminApi, type AuditLogRecord } from '../../../api/superAdmin.api';
import { LoadingState } from '../../../components/common/LoadingState';
import { EmptyState } from '../../../components/common/EmptyState';
import { Modal } from '../../../components/common/Modal';
import { Pagination } from '../../../components/common/Pagination';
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

export const SuperAdminAuditLogsPage: React.FC = () => {
  const { t, language } = useLanguage();
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalLogs, setTotalLogs] = useState(0);
  const [selectedLog, setSelectedLog] = useState<AuditLogRecord | null>(null);

  const itemsPerPage = 10;

  const fetchLogs = async () => {
    setLoading(true);
    const res = await superAdminApi.getAuditLogs({
      page: currentPage,
      limit: itemsPerPage,
    });
    setLogs(res.logs || []);
    if (res.pagination) {
      setTotalLogs(res.pagination.total);
    } else {
      setTotalLogs(res.logs?.length || 0);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchLogs();
  }, [currentPage]);

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      !search ||
      log.actorEmail?.toLowerCase().includes(search.toLowerCase()) ||
      log.action?.toLowerCase().includes(search.toLowerCase()) ||
      log.remarks?.toLowerCase().includes(search.toLowerCase()) ||
      log.ip?.toLowerCase().includes(search.toLowerCase());

    const matchesAction =
      actionFilter === 'ALL' ||
      log.action === actionFilter;

    return matchesSearch && matchesAction;
  });

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'USER_PAYMENT_STATUS_UPDATED':
        return (
          <StatusPill tone="emerald" icon={<CheckCircle2 size={12} />}>
            {t.payments}
          </StatusPill>
        );
      case 'PERMISSIONS_UPDATED':
        return (
          <StatusPill tone="purple" icon={<ShieldAlert size={12} />}>
            {t.adminPermissions}
          </StatusPill>
        );
      case 'USER_PROMOTED_TO_ADMIN':
        return (
          <StatusPill tone="sky" icon={<UserCheck size={12} />}>
            {t.adminManagement}
          </StatusPill>
        );
      case 'ADMIN_ROLE_REVOKED':
        return <StatusPill tone="amber">{t.roleAdmin}</StatusPill>;
      case 'USER_DELETED':
        return <StatusPill tone="rose">{t.delete}</StatusPill>;
      default:
        return <StatusPill tone="slate">{action}</StatusPill>;
    }
  };

  const totalPages = Math.ceil(totalLogs / itemsPerPage) || 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Activity className="text-teal-700" size={24} />
            {t.auditLogs}
          </h2>
          <p className="text-xs text-slate-500">
            {language === 'hi'
              ? 'सिस्टम में की गई सभी प्रशासनिक कार्रवाइयों का सत्यापन रिकॉर्ड'
              : 'Complete audit log of all administrative actions and changes'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchLogs()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
          >
            <RotateCcw size={14} /> {t.refreshData}
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholderLogs}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-xs font-semibold text-slate-800 outline-none focus:border-teal-600 focus:bg-white"
            />
          </div>

          <div className="w-full sm:w-auto flex items-center gap-2">
            <Filter size={15} className="text-slate-400 shrink-0" />
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-teal-600 focus:bg-white"
            >
              <option value="ALL">{t.allActions}</option>
              <option value="USER_PAYMENT_STATUS_UPDATED">{t.payments}</option>
              <option value="PERMISSIONS_UPDATED">{t.adminPermissions}</option>
              <option value="USER_PROMOTED_TO_ADMIN">{t.adminManagement}</option>
              <option value="ADMIN_ROLE_REVOKED">{t.roleAdmin}</option>
              <option value="USER_DELETED">{t.delete}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingState />
      ) : filteredLogs.length === 0 ? (
        <EmptyState />
      ) : (
        <div className={TABLE_CARD_CLASS}>
          <div className="overflow-x-auto">
            <table className={TABLE_CLASS}>
              <thead className={THEAD_CLASS}>
                <tr>
                  <th className={TH_CLASS}>{t.timestamp}</th>
                  <th className={TH_CLASS}>{t.actions}</th>
                  <th className={TH_CLASS}>{t.actor}</th>
                  <th className={TH_CLASS}>{t.remarks}</th>
                  <th className={TH_CLASS}>IP Address</th>
                  <th className={`${TH_CLASS} text-right`}>{t.diffs}</th>
                </tr>
              </thead>
              <tbody className={TBODY_CLASS}>
                {filteredLogs.map((log) => (
                  <tr key={log._id} className={TR_CLASS}>
                    <td className={`${TD_CLASS} text-xs font-semibold text-slate-500 whitespace-nowrap`}>
                      <div className="flex items-center gap-1.5">
                        <Clock size={13} className="text-teal-700" />
                        {new Date(log.createdAt).toLocaleString(language === 'hi' ? 'hi-IN' : 'en-US', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </div>
                    </td>
                    <td className={`${TD_CLASS} whitespace-nowrap`}>{getActionBadge(log.action)}</td>
                    <td className={TD_CLASS}>
                      <div>
                        <p className="font-bold text-slate-900 text-xs">{log.actorEmail || 'System'}</p>
                        <span className="text-[10px] font-extrabold text-teal-700 uppercase bg-teal-50 px-1.5 py-0.5 rounded">
                          {log.actorRole || 'SUPERADMIN'}
                        </span>
                      </div>
                    </td>
                    <td className={`${TD_CLASS} text-xs text-slate-700 max-w-xs truncate`} title={log.remarks}>
                      {log.remarks || '-'}
                    </td>
                    <td className={`${TD_CLASS} font-mono text-[11px] text-slate-500 whitespace-nowrap`}>
                      {log.ip || '127.0.0.1'}
                    </td>
                    <td className={ACTIONS_TD_CLASS}>
                      {(log.previousValue || log.newValue) ? (
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-100 transition shadow-2xs"
                          title={t.viewDetails}
                        >
                          <Eye size={13} /> {t.diffs}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 font-semibold">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={totalLogs}
            itemsPerPage={itemsPerPage}
          />
        </div>
      )}

      {/* Diffs Modal */}
      <Modal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={language === 'hi' ? 'ऑडिट परिवर्तन विवरण' : 'Change Audit Diffs'}
        maxWidth="lg"
      >
        {selectedLog && (
          <div className="space-y-4 text-xs">
            <div className="rounded-2xl bg-slate-50 p-3 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-slate-400 font-bold block text-[10px]">{t.actions}</span>
                <span className="font-bold text-slate-900 text-sm">{selectedLog.action}</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold block text-[10px]">{t.actor}</span>
                <span className="font-bold text-teal-800">{selectedLog.actorEmail}</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold block text-[10px]">{t.timestamp}</span>
                <span className="font-semibold text-slate-700">{new Date(selectedLog.createdAt).toLocaleString()}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-3">
                <div className="flex items-center gap-1.5 text-rose-800 font-bold mb-2 pb-1 border-b border-rose-200">
                  <FileCode size={14} /> {language === 'hi' ? 'पिछला मान' : 'Previous Value'}
                </div>
                <pre className="p-2 rounded-xl bg-white border border-rose-100 font-mono text-[11px] text-slate-800 overflow-x-auto max-h-60">
                  {selectedLog.previousValue
                    ? JSON.stringify(selectedLog.previousValue, null, 2)
                    : (language === 'hi' ? '(कोई पूर्व डेटा नहीं)' : '(No prior data)')}
                </pre>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3">
                <div className="flex items-center gap-1.5 text-emerald-800 font-bold mb-2 pb-1 border-b border-emerald-200">
                  <CheckCircle2 size={14} /> {language === 'hi' ? 'नया मान' : 'New Value'}
                </div>
                <pre className="p-2 rounded-xl bg-white border border-emerald-100 font-mono text-[11px] text-slate-800 overflow-x-auto max-h-60">
                  {selectedLog.newValue
                    ? JSON.stringify(selectedLog.newValue, null, 2)
                    : (language === 'hi' ? '(कोई नया डेटा नहीं)' : '(No new data)')}
                </pre>
              </div>
            </div>

            {selectedLog.remarks && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <span className="text-[11px] font-bold text-slate-500 block mb-0.5">{t.remarks}:</span>
                <p className="font-semibold text-slate-800">{selectedLog.remarks}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
