import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";

const SECRET = process.env.JWT_SECRET || "dev-secret";

export async function login(req, res) {
  const { email, password } = req.body;
  const u = await User.findOne({
    where: { email },
    attributes: ["id", "role", "name", "email", "phone", "password_hash"],
  });

  if (!u || !(await bcrypt.compare(password ?? "", u.password_hash))) {
    throw new ApiError(401, "Email atau password salah");
  }

  const user = { id: u.id, role: u.role, name: u.name, email: u.email, phone: u.phone };
  const token = jwt.sign({ id: u.id, role: u.role }, SECRET, { expiresIn: "7d" });

  res.json({ token, user });
}

export function logout(_req, res) {
  res.status(204).end();
}

export async function getMe(req, res) {
  const u = await User.findByPk(req.user.id, {
    attributes: ["id", "role", "name", "email", "phone"],
  });
  if (!u) throw new ApiError(404, "User tidak ditemukan");
  res.json(u);
}
