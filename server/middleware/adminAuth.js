import jwt from "jsonwebtoken";

function clean(value) {
  if (value == null) return "";
  return String(value).replace(/^["']|["']$/g, "").trim();
}

function normEmail(value) {
  return clean(value).toLowerCase();
}

export const adminProtect = (req, res, next) => {
  const raw = req.headers.authorization || req.headers.Authorization;
  let token = raw;
  if (typeof raw === "string" && raw.startsWith("Bearer ")) {
    token = raw.slice(7);
  }
  if (!token) {
    return res.json({ success: false, message: "Not authorized" });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded || decoded.admin !== true) {
      return res.json({ success: false, message: "Not authorized" });
    }
    const currentAdminEmail = normEmail(process.env.ADMIN_EMAIL);
    const tokenAdminEmail = normEmail(decoded.adminEmail);
    if (!currentAdminEmail || !tokenAdminEmail || tokenAdminEmail !== currentAdminEmail) {
      return res.json({
        success: false,
        message: "Admin email was updated on the server. Please sign in again with the new ADMIN_EMAIL.",
      });
    }
    req.admin = true;
    next();
  } catch {
    return res.json({ success: false, message: "Not authorized" });
  }
};
