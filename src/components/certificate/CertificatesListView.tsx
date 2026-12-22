import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, ChevronsUpDown, Download, Eye, Filter, Home, ListFilter, MapPin, RotateCcw } from 'lucide-react';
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
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-lg font-black text-slate-900 shrink-0">{t.certificates}</h2>
          <Home size={14} className="text-slate-400 shrink-0 hidden sm:inline" />
          <span className="text-slate-300 hidden sm:inline">/</span>
          <span className="text-xs text-slate-500 truncate hidden sm:inline">{subtitle}</span>
        </div>
        {headerBadge}
      </div>

      {/* Filter Card */}
      <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50/80 via-white to-cyan-50/40 p-3 shadow-xs">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setCurrentPage(1);
              }}
              placeholder={t.searchPlaceholderCertificates}
            />

            <div className="relative flex items-center">
              <MapPin size={14} className="pointer-events-none absolute left-3 text-teal-700/70" />
              <select
                value={effectiveDistrict}
                disabled={isAreaAdmin}
                onChange={(e) => handleDistrictChange(e.target.value)}
                aria-label={t.cityDistrict}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-7 text-xs font-semibold text-slate-700 shadow-2xs outline-none focus:border-teal-600 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                <option value="">{t.allDistricts}</option>
                {districtOptions.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative flex items-center">
              <ListFilter size={14} className="pointer-events-none absolute left-3 text-teal-700/70" />
              <select
                value={effectiveTehsil}
                disabled={isTehsilAdmin || !effectiveDistrict}
                onChange={(e) => handleTehsilChange(e.target.value)}
                aria-label={t.tehsilLabel}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-7 text-xs font-semibold text-slate-700 shadow-2xs outline-none focus:border-teal-600 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <option value="">{t.allTehsils}</option>
                {tehsilOptions.map((teh) => (
                  <option key={teh} value={teh}>
                    {teh}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative flex items-center">
              <Filter size={14} className="pointer-events-none absolute left-3 text-teal-700/70" />
              <select
                value={downloadFilter}
                onChange={(e) => {
                  setDownloadFilter(e.target.value as CertificateDownloadFilter);
                  setCurrentPage(1);
                }}
                aria-label={t.allDownloads}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-7 text-xs font-semibold text-slate-700 shadow-2xs outline-none focus:border-teal-600 cursor-pointer"
              >
                {[
                  { label: t.allDownloads, value: 'all' },
                  { label: t.downloadedOnly, value: 'downloaded' },
                  { label: t.notDownloadedOnly, value: 'not_downloaded' },
                ].map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative flex items-center sm:col-span-2">
              <Calendar size={14} className="pointer-events-none absolute left-3 text-teal-700/70" />
              <input
                type="date"
                value={issuedDateFilter}
                aria-label={t.issuedDate}
                onChange={(e) => {
                  setIssuedDateFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs font-semibold text-slate-700 shadow-2xs outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div className="flex lg:flex-col justify-end gap-2 lg:w-36 shrink-0">
            <button
              type="button"
              onClick={handleResetFilters}
              disabled={!hasActiveFilters}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 py-2 px-3 text-xs font-bold text-slate-700 shadow-2xs transition disabled:opacity-45 disabled:cursor-not-allowed"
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
                  <th className={TH_CLASS}>
                    <span className="inline-flex items-center gap-1">{t.regId} <ChevronsUpDown size={11} className="opacity-70" /></span>
                  </th>
                  <th className={TH_CLASS}>{t.name}</th>
                  <th className={TH_CLASS}>
                    <span className="inline-flex items-center gap-1">{t.cityDistrict} <ChevronsUpDown size={11} className="opacity-70" /></span>
                  </th>
                  <th className={TH_CLASS}>
                    <span className="inline-flex items-center gap-1">{t.issuedDate} <ChevronsUpDown size={11} className="opacity-70" /></span>
                  </th>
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
                      <StatusPill tone="teal" icon={downloadBadgeIcon || <Download size={12} />}>
                        {c.downloadCount} {t.downloadsTimes}
                      </StatusPill>
                    </td>
                    <td className={ACTIONS_TD_CLASS}>
                      <button
                        type="button"
                        onClick={() => setSelectedCert(c)}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-teal-800 transition"
                      >
                        {actionIcon || <Eye size={13} />}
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
