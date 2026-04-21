import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
  const raw = req.headers.authorization || req.headers.Authorization;
  let token = raw;
  if (typeof raw === "string" && raw.startsWith("Bearer ")) {
    token = raw.slice(7);
  }
  if (!token) {
    return res.json({ success: false, message: "Not Authorized" });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = typeof decoded === "string" ? decoded : decoded.userId || decoded.sub || decoded.id;
    if (!userId) {
      return res.json({ success: false, message: "Not Authorized" });
    }
    req.user = await User.findById(userId).select("-password");
    if (!req.user) {
      return res.json({ success: false, message: "Not Authorized" });
    }
    next();
  } catch {
    return res.json({ success: false, message: "Not Authorized" });
  }
};
