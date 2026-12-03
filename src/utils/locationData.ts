import rawData from '../data/data.json';

export interface Village {
  id: number;
  name: string;
}

export interface Tehsil {
  id: number;
  name: string;
  villages: Village[];
}

export interface District {
  id: number;
  name: string;
  rtoCode?: string;
  tehsils: Tehsil[];
}

export const locationData: District[] = rawData as District[];

export const getDistricts = (): District[] => {
  return locationData;
};

export const getTehsilsByDistrict = (districtName: string): Tehsil[] => {
  if (!districtName) return [];
  const district = locationData.find(
    (d) => d.name.trim().toLowerCase() === districtName.trim().toLowerCase()
  );
  return district ? district.tehsils : [];
};

export const getVillagesByTehsil = (
  districtName: string,
  tehsilName: string
): Village[] => {
  if (!districtName || !tehsilName) return [];
  const tehsils = getTehsilsByDistrict(districtName);
  const tehsil = tehsils.find(
    (t) => t.name.trim().toLowerCase() === tehsilName.trim().toLowerCase()
  );
  return tehsil ? tehsil.villages : [];
};
