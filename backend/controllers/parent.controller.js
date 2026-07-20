import bcrypt from "bcryptjs";
import { User, Student, SavingsAccount } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";

export async function getAll(_req, res) {
  const parents = await User.findAll({
    where: { role: "parent" },
    attributes: ["id", "name", "email", "phone"],
    order: [["id", "ASC"]],
  });
  const data = parents.map((p) => ({
    id: p.id,
    name: p.name,
    email: p.email,
    phone: p.phone ?? "",
  }));
  res.json(data);
}

export async function create(req, res) {
  const { name, email, phone } = req.body;
  const hash = await bcrypt.hash("password", 10);
  const u = await User.create({
    role: "parent",
    name,
    email,
    phone,
    password_hash: hash,
  });
  res.json({
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
  });
}

export async function update(req, res) {
  const { id } = req.params;
  const u = await User.findOne({ where: { id, role: "parent" } });
  if (!u) throw new ApiError(404, "Orang tua tidak ditemukan");

  const { name, email, phone } = req.body;
  if (name !== undefined) u.name = name;
  if (email !== undefined) u.email = email;
  if (phone !== undefined) u.phone = phone;
  await u.save();

  res.json({
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
  });
}

export async function remove(req, res) {
  const { id } = req.params;
  await User.destroy({ where: { id, role: "parent" } });
  res.status(204).end();
}

export async function getChildren(req, res) {
  const { id } = req.params;
  const parentUser = await User.findByPk(id, {
    include: [
      {
        model: Student,
        as: "children",
        include: [
          { model: SavingsAccount, as: "savings_account", attributes: ["balance"] },
          { model: User, as: "parents", attributes: ["id"], through: { attributes: [] } },
        ],
      },
    ],
    order: [[{ model: Student, as: "children" }, "id", "ASC"]],
  });

  if (!parentUser) throw new ApiError(404, "Orang tua tidak ditemukan");

  const children = (parentUser.children || []).map((s) => {
    const parents = s.parents || [];
    const parentId = parents.length ? [...parents].sort((a, b) => Number(a.id) - Number(b.id))[0].id : null;
    return {
      id: s.id,
      nisn: s.nisn,
      barcode_value: s.barcode_value,
      name: s.name,
      education_level_id: s.education_level_id,
      class_id: s.class_id,
      status: s.status,
      balance: s.savings_account ? Number(s.savings_account.balance) : 0,
      parent_user_id: parentId,
    };
  });

  res.json(children);
}
