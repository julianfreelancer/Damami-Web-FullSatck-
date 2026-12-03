import type { Request, Response } from "../http/types";
import User from "../models/user.model";

// Helper distinct list aggregator
export const getDistricts = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const districts = await User.distinct("district", { district: { $ne: "" } });
  res.json({
    success: true,
    data: districts.sort(),
  });
};

export const getTehsils = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const { district } = req.query;
  const filter = district ? { district: String(district), tehsil: { $ne: "" } } : { tehsil: { $ne: "" } };
  const tehsils = await User.distinct("tehsil", filter);
  res.json({
    success: true,
    data: tehsils.sort(),
  });
};

export const getVillages = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const { district, tehsil } = req.query;
  const filter: Record<string, unknown> = { village: { $ne: "" } };
  if (district) filter.district = String(district);
  if (tehsil) filter.tehsil = String(tehsil);

  const villages = await User.distinct("village", filter);
  res.json({
    success: true,
    data: villages.sort(),
  });
};
