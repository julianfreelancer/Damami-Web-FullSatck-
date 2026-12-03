import React, { useState, useEffect } from 'react';
import {
  getDistricts,
  getTehsilsByDistrict,
  getVillagesByTehsil,
} from '../utils/locationData';
import { useLanguage } from '../contexts/LanguageContext';

interface LocationSelectGroupProps {
  district: string;
  tehsil: string;
  village: string;
  onDistrictChange: (district: string) => void;
  onTehsilChange: (tehsil: string) => void;
  onVillageChange: (village: string) => void;
}

export const LocationSelectGroup: React.FC<LocationSelectGroupProps> = ({
  district,
  tehsil,
  village,
  onDistrictChange,
  onTehsilChange,
  onVillageChange,
}) => {
  const { t } = useLanguage();

  const districts = getDistricts();
  const tehsils = getTehsilsByDistrict(district);
  const villages = getVillagesByTehsil(district, tehsil);

  // States for "Other" custom input toggles
  const [isCustomDistrict, setIsCustomDistrict] = useState(false);
  const [isCustomTehsil, setIsCustomTehsil] = useState(false);
  const [isCustomVillage, setIsCustomVillage] = useState(false);

  // Sync custom input state if current value is not in options list
  useEffect(() => {
    if (district && district !== 'other' && !districts.some((d) => d.name === district)) {
      setIsCustomDistrict(true);
    }
  }, [district, districts]);

  useEffect(() => {
    if (tehsil && tehsil !== 'other' && !tehsils.some((tItem) => tItem.name === tehsil)) {
      setIsCustomTehsil(true);
    }
  }, [tehsil, tehsils]);

  useEffect(() => {
    if (village && village !== 'other' && !villages.some((vItem) => vItem.name === village)) {
      setIsCustomVillage(true);
    }
  }, [village, villages]);

  const handleDistrictSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === 'other') {
      setIsCustomDistrict(true);
      onDistrictChange('');
    } else {
      setIsCustomDistrict(false);
      onDistrictChange(val);
    }
    // Reset child dependent fields
    setIsCustomTehsil(false);
    onTehsilChange('');
    setIsCustomVillage(false);
    onVillageChange('');
  };

  const handleTehsilSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === 'other') {
      setIsCustomTehsil(true);
      onTehsilChange('');
    } else {
      setIsCustomTehsil(false);
      onTehsilChange(val);
    }
    // Reset village dependent field
    setIsCustomVillage(false);
    onVillageChange('');
  };

  const handleVillageSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === 'other') {
      setIsCustomVillage(true);
      onVillageChange('');
    } else {
      setIsCustomVillage(false);
      onVillageChange(val);
    }
  };

  return (
    <>
      {/* 1. District Dropdown (जिला) */}
      <div className="block">
        <label className="mb-1 block text-xs font-bold text-slate-700 sm:text-sm">
          {t.districtLabel}
        </label>
        {!isCustomDistrict ? (
          <select
            value={district}
            onChange={handleDistrictSelect}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
          >
            <option value="">{t.selectDistrict}</option>
            {districts.map((d) => (
              <option key={d.id} value={d.name}>
                {d.name}
              </option>
            ))}
            <option value="other">{t.otherTypeHere}</option>
          </select>
        ) : (
          <div className="flex gap-1.5">
            <input
              type="text"
              value={district}
              onChange={(e) => onDistrictChange(e.target.value)}
              placeholder={t.enterDistrict}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <button
              type="button"
              onClick={() => {
                setIsCustomDistrict(false);
                onDistrictChange('');
              }}
              className="rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-200"
              title={t.fromList}
            >
              {t.fromList}
            </button>
          </div>
        )}
      </div>

      {/* 2. Tehsil Dropdown (तहसील) */}
      <div className="block">
        <label className="mb-1 block text-xs font-bold text-slate-700 sm:text-sm">
          {t.tehsilLabel}
        </label>
        {!isCustomTehsil ? (
          <select
            value={tehsil}
            onChange={handleTehsilSelect}
            disabled={!district && !isCustomDistrict}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
          >
            <option value="">
              {!district
                ? t.firstSelectDistrict
                : t.selectTehsil}
            </option>
            {tehsils.map((tItem) => (
              <option key={tItem.id} value={tItem.name}>
                {tItem.name}
              </option>
            ))}
            {district && <option value="other">{t.otherTypeHere}</option>}
          </select>
        ) : (
          <div className="flex gap-1.5">
            <input
              type="text"
              value={tehsil}
              onChange={(e) => onTehsilChange(e.target.value)}
              placeholder={t.enterTehsil}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <button
              type="button"
              onClick={() => {
                setIsCustomTehsil(false);
                onTehsilChange('');
              }}
              className="rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-200"
              title={t.fromList}
            >
              {t.fromList}
            </button>
          </div>
        )}
      </div>

      {/* 3. Village Dropdown (गाँव) */}
      <div className="block">
        <label className="mb-1 block text-xs font-bold text-slate-700 sm:text-sm">
          {t.villageLabel}
        </label>
        {!isCustomVillage ? (
          <select
            value={village}
            onChange={handleVillageSelect}
            disabled={!tehsil && !isCustomTehsil}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
          >
            <option value="">
              {!tehsil
                ? t.firstSelectTehsil
                : t.selectVillage}
            </option>
            {villages.map((vItem) => (
              <option key={vItem.id} value={vItem.name}>
                {vItem.name}
              </option>
            ))}
            {tehsil && <option value="other">{t.otherTypeHere}</option>}
          </select>
        ) : (
          <div className="flex gap-1.5">
            <input
              type="text"
              value={village}
              onChange={(e) => onVillageChange(e.target.value)}
              placeholder={t.enterVillage}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <button
              type="button"
              onClick={() => {
                setIsCustomVillage(false);
                onVillageChange('');
              }}
              className="rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-200"
              title={t.fromList}
            >
              {t.fromList}
            </button>
          </div>
        )}
      </div>
    </>
  );
};
