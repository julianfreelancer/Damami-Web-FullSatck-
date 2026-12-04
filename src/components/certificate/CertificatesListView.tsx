import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Download, Eye, Filter, RotateCcw } from 'lucide-react';
import { certificateApi, type CertificateRecord } from '../../api/certificate.api';
import { LoadingState } from '../common/LoadingState';
import { EmptyState } from '../common/EmptyState';
import { SearchBar } from '../common/SearchBar';
import { FilterDropdown } from '../common/FilterDropdown';
import { Pagination } from '../common/Pagination';
import {
  ACTIONS_TD_CLASS,
  REG_ID_TD_CLASS,
  StatusPill,
  TABLE_CARD_CLASS,
  TABLE_CLASS,
  TBODY_CLASS,
  TD_CLASS,
  THEAD_CLASS,
  TH_CLASS,
  TR_CLASS,
} from '../common/TablePrimitives';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { CertificatePreviewModal } from './CertificatePreviewModal';
import { buildCertificateData } from '../../utils/certificateDownload';
import { getDistricts, getTehsilsByDistrict } from '../../utils/locationData';
import {
  filterCertificates,
  mergeUniqueOptions,
  type CertificateDownloadFilter,
} from '../../utils/certificateFilter';

interface CertificatesListViewProps {
  subtitle: string;
  headerBadge?: React.ReactNode;
  actionIcon?: React.ReactNode;
  downloadBadgeIcon?: React.ReactNode;
}

const ITEMS_PER_PAGE = 10;

export const CertificatesListView: React.FC<CertificatesListViewProps> = ({
  subtitle,
  headerBadge,
  actionIcon,
  downloadBadgeIcon,
}) => {
  const { t } = useLanguage();
  const { role, user: authUser } = useAuth();
  const isTehsilAdmin = role === 'TEHSIL_ADMIN';
  const isDistrictAdmin = role === 'DISTRICT_ADMIN';
  const isAreaAdmin = isTehsilAdmin || isDistrictAdmin;

  const [certs, setCerts] = useState<CertificateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCert, setSelectedCert] = useState<CertificateRecord | null>(null);

  const [search, setSearch] = useState('');
  const [downloadFilter, setDownloadFilter] = useState<CertificateDownloadFilter>('all');
  const [districtFilter, setDistrictFilter] = useState('');
  const [tehsilFilter, setTehsilFilter] = useState('');
  const [issuedDateFilter, setIssuedDateFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    certificateApi.getCertificates().then((res) => {
      setCerts(res);
      setLoading(false);
    });
  }, []);

  const effectiveDistrict = isAreaAdmin ? authUser?.assignedDistrict || '' : districtFilter;
  const effectiveTehsil = isTehsilAdmin ? authUser?.assignedTehsil || '' : tehsilFilter;

  const districtOptions = useMemo(
    () =>
      mergeUniqueOptions(
        getDistricts().map((d) => d.name),
        certs.map((c) => c.district),
      ),
    [certs],
  );

  const tehsilOptions = useMemo(() => {
    if (!effectiveDistrict) return [];
    const matchingCertTehsils = certs
      .filter((c) => (c.district || '').trim().toLowerCase() === effectiveDistrict.trim().toLowerCase())
      .map((c) => c.tehsil);

    return mergeUniqueOptions(
      getTehsilsByDistrict(effectiveDistrict).map((teh) => teh.name),
      matchingCertTehsils,
    );
  }, [certs, effectiveDistrict]);

  const filteredCerts = useMemo(
    () =>
      filterCertificates(certs, {
        search,
        downloadStatus: downloadFilter,
        district: effectiveDistrict,
        tehsil: effectiveTehsil,
        issuedDate: issuedDateFilter,
      }),
    [certs, search, downloadFilter, effectiveDistrict, effectiveTehsil, issuedDateFilter],
  );

  const totalPages = Math.max(1, Math.ceil(filteredCerts.length / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedCerts = filteredCerts.slice(
    (safeCurrentPage - 1) * ITEMS_PER_PAGE,
    safeCurrentPage * ITEMS_PER_PAGE,
  );

  const handleDistrictChange = (dist: string) => {
    if (isAreaAdmin) return;
    setDistrictFilter(dist);
    setTehsilFilter('');
    setCurrentPage(1);
  };

  const handleTehsilChange = (teh: string) => {
    if (isTehsilAdmin) return;
    setTehsilFilter(teh);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearch('');
    setDownloadFilter('all');
    if (!isAreaAdmin) setDistrictFilter('');
    if (!isTehsilAdmin) setTehsilFilter('');
    setIssuedDateFilter('');
    setCurrentPage(1);
  };

  const hasActiveFilters = Boolean(
    search ||
      downloadFilter !== 'all' ||
      (!isAreaAdmin && districtFilter) ||
      (!isTehsilAdmin && tehsilFilter) ||
      issuedDateFilter,
  );

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">{t.certificates}</h2>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        {headerBadge}
      </div>

      {/* Search & Filter Section */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="flex-1 w-full">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setCurrentPage(1);
              }}
              placeholder={t.searchPlaceholderCertificates}
            />
          </div>
          <div className="w-full sm:w-auto flex flex-wrap gap-2">
            <FilterDropdown
              value={downloadFilter}
              onChange={(val) => {
                setDownloadFilter(val as CertificateDownloadFilter);
                setCurrentPage(1);
              }}
              options={[
                { label: t.allDownloads, value: 'all' },
                { label: t.downloadedOnly, value: 'downloaded' },
                { label: t.notDownloadedOnly, value: 'not_downloaded' },
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1 flex items-center gap-1">
              <Filter size={12} />
              {t.cityDistrict}
            </label>
            <select
              value={effectiveDistrict}
              disabled={isAreaAdmin}
              onChange={(e) => handleDistrictChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-teal-600 focus:bg-white disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <option value="">{t.allDistricts}</option>
              {districtOptions.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              {t.tehsilLabel}
            </label>
            <select
              value={effectiveTehsil}
              disabled={isTehsilAdmin || !effectiveDistrict}
              onChange={(e) => handleTehsilChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-teal-600 focus:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">{t.allTehsils}</option>
              {tehsilOptions.map((teh) => (
                <option key={teh} value={teh}>
                  {teh}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1 flex items-center gap-1">
              <Calendar size={12} />
              {t.issuedDate}
            </label>
            <input
              type="date"
              value={issuedDateFilter}
              onChange={(e) => {
                setIssuedDateFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-teal-600 focus:bg-white"
            />
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={handleResetFilters}
              disabled={!hasActiveFilters}
              className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 py-2 px-3 text-xs font-bold text-slate-700 transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <RotateCcw size={13} />
              {t.resetFilters}
            </button>
          </div>
        </div>
      </div>

      {filteredCerts.length === 0 ? (
        <EmptyState />
      ) : (
        <div className={TABLE_CARD_CLASS}>
          <div className="overflow-x-auto">
            <table className={TABLE_CLASS}>
              <thead className={THEAD_CLASS}>
                <tr>
                  <th className={TH_CLASS}>{t.regId}</th>
                  <th className={TH_CLASS}>{t.name}</th>
                  <th className={TH_CLASS}>{t.cityDistrict}</th>
                  <th className={TH_CLASS}>{t.issuedDate}</th>
                  <th className={`${TH_CLASS} text-center`}>{t.downloadsCount}</th>
                  <th className={`${TH_CLASS} text-right`}>{t.actions}</th>
                </tr>
              </thead>
              <tbody className={TBODY_CLASS}>
                {paginatedCerts.map((c) => (
                  <tr key={c.id} className={TR_CLASS}>
                    <td className={REG_ID_TD_CLASS}>{c.regId}</td>
                    <td className={`${TD_CLASS} font-bold text-slate-900 whitespace-nowrap`}>{c.userName}</td>
                    <td className={`${TD_CLASS} text-slate-600 whitespace-nowrap`}>{c.district}</td>
                    <td className={`${TD_CLASS} text-slate-600 text-xs whitespace-nowrap`}>{c.issuedDate}</td>
                    <td className={`${TD_CLASS} text-center whitespace-nowrap`}>
                      <StatusPill tone="teal" icon={downloadBadgeIcon || <Download size={13} />}>
                        {c.downloadCount} {t.downloadsTimes}
                      </StatusPill>
                    </td>
                    <td className={ACTIONS_TD_CLASS}>
                      <button
                        type="button"
                        onClick={() => setSelectedCert(c)}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-800 transition"
                      >
                        {actionIcon || <Eye size={14} />}
                        {t.downloadCertificate}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={safeCurrentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={filteredCerts.length}
            itemsPerPage={ITEMS_PER_PAGE}
          />
        </div>
      )}

      {selectedCert && (
        <CertificatePreviewModal
          isOpen={Boolean(selectedCert)}
          onClose={() => setSelectedCert(null)}
          certData={buildCertificateData(selectedCert)}
          targetId={selectedCert.id}
          isPaid={true}
          paymentStatus="paid"
          onDownloaded={(newCount) => {
            setCerts((prev) =>
              prev.map((item) =>
                item.id === selectedCert.id
                  ? { ...item, downloadCount: newCount ?? item.downloadCount + 1 }
                  : item,
              ),
            );
          }}
        />
      )}
    </div>
  );
};
