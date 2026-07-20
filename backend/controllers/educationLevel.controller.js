import { EducationLevel } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";

export async function getAll(_req, res) {
  const levels = await EducationLevel.findAll({
    attributes: ["id", "code", "name"],
    order: [["sort_order", "ASC"], ["id", "ASC"]],
  });
  res.json(levels);
}

export async function create(req, res) {
  const { code, name } = req.body;
  const level = await EducationLevel.create({ code, name });
  res.json({ id: level.id, code: level.code, name: level.name });
}

export async function update(req, res) {
  const { id } = req.params;
  const level = await EducationLevel.findByPk(id);
  if (!level) throw new ApiError(404, "Jenjang pendidikan tidak ditemukan");

  const { code, name } = req.body;
  if (code !== undefined) level.code = code;
  if (name !== undefined) level.name = name;
  await level.save();

  res.json({ id: level.id, code: level.code, name: level.name });
}

export async function remove(req, res) {
  const { id } = req.params;
  await EducationLevel.destroy({ where: { id } });
  res.status(204).end();
}
