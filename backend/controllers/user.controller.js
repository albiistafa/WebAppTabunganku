import bcrypt from "bcryptjs";
import { User } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";

export async function getAll(_req, res) {
  const users = await User.findAll({
    attributes: ["id", "role", "name", "email", "phone"],
    order: [["id", "ASC"]],
  });
  res.json(users);
}

export async function create(req, res) {
  const { role, name, email, phone } = req.body;
  const hash = await bcrypt.hash("password", 10);
  const u = await User.create({
    role,
    name,
    email,
    phone,
    password_hash: hash,
  });
  res.json({
    id: u.id,
    role: u.role,
    name: u.name,
    email: u.email,
  });
}

export async function update(req, res) {
  const { id } = req.params;
  const u = await User.findByPk(id);
  if (!u) throw new ApiError(404, "User tidak ditemukan");

  const allowed = ["role", "name", "email", "phone"];
  for (const k of allowed) {
    if (k in req.body) u[k] = req.body[k];
  }
  await u.save();

  res.json({
    id: u.id,
    role: u.role,
    name: u.name,
    email: u.email,
  });
}

export async function remove(req, res) {
  const { id } = req.params;
  await User.destroy({ where: { id } });
  res.status(204).end();
}
