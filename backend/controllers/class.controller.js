import { Class } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";

const intOrNull = (v) => (v === undefined || v === "" || v === null ? null : Number(v));

export async function getAll(req, res) {
  const levelId = intOrNull(req.query.education_level_id);
  const where = {};
  if (levelId !== null) {
    where.education_level_id = levelId;
  }
  const classes = await Class.findAll({
    where,
    attributes: ["id", "education_level_id", "name", "academic_year"],
    order: [["id", "ASC"]],
  });
  res.json(classes);
}

export async function create(req, res) {
  const { education_level_id, name, academic_year } = req.body;
  const cls = await Class.create({ education_level_id, name, academic_year });
  res.json({
    id: cls.id,
    education_level_id: cls.education_level_id,
    name: cls.name,
    academic_year: cls.academic_year,
  });
}

export async function update(req, res) {
  const { id } = req.params;
  const cls = await Class.findByPk(id);
  if (!cls) throw new ApiError(404, "Kelas tidak ditemukan");

  const { education_level_id, name, academic_year } = req.body;
  if (education_level_id !== undefined) cls.education_level_id = education_level_id;
  if (name !== undefined) cls.name = name;
  if (academic_year !== undefined) cls.academic_year = academic_year;
  await cls.save();

  res.json({
    id: cls.id,
    education_level_id: cls.education_level_id,
    name: cls.name,
    academic_year: cls.academic_year,
  });
}

export async function remove(req, res) {
  const { id } = req.params;
  await Class.destroy({ where: { id } });
  res.status(204).end();
}
