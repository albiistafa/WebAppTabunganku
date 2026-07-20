import jwt from "jsonwebtoken";
import { ApiError } from "../utils/apiError.js";

const SECRET = process.env.JWT_SECRET || "dev-secret";

export function auth(req, _res, next) {
  const h = req.headers.authorization;
  const token = h?.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) throw new ApiError(401, "Unauthorized");
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    throw new ApiError(401, "Token tidak valid");
  }
}

export const role = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user.role)) throw new ApiError(403, "Akses ditolak");
  next();
};

export const STAFF = ["admin_tabungan", "yayasan", "super_admin"];
export const MANAGER = ["yayasan", "super_admin"];
