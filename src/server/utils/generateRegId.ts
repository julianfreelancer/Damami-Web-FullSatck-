import User from "../models/user.model";

export const generateNextRegId = async (): Promise<string> => {
  const currentYear = new Date().getFullYear();
  const prefix = `MDS/${currentYear}/`;

  const [count, latestUser] = await Promise.all([
    User.countDocuments({ regId: { $exists: true, $ne: "" } }),
    User.findOne({ regId: { $regex: `^${prefix}\\d+$` } })
      .sort({ regId: -1 })
      .select("regId")
      .lean(),
  ]);

  let maxExistingSeq = 0;
  if (latestUser?.regId) {
    const seqPart = Number.parseInt(latestUser.regId.slice(prefix.length), 10);
    if (!Number.isNaN(seqPart)) maxExistingSeq = seqPart;
  }

  const nextSeq = Math.max(count + 125, maxExistingSeq + 1);
  return `${prefix}${String(nextSeq).padStart(5, "0")}`;
};
