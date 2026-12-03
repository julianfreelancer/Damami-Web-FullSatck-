import User from "../models/user.model";

export const generateNextRegId = async (): Promise<string> => {
  const currentYear = new Date().getFullYear();
  const count = await User.countDocuments({ regId: { $exists: true, $ne: "" } });
  const nextSeq = count + 125; // Matching sequence numbering in client mock
  return `MDS/${currentYear}/${String(nextSeq).padStart(5, "0")}`;
};
