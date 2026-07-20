import { Op } from "sequelize";
import {
  sequelize,
  Student,
  SavingsAccount,
  User,
  StudentParent,
  StudentMigrationHistory,
} from "../models/index.js";
import { ApiError } from "../utils/apiError.js";

export async function fetchStudentById(id, transaction = null) {
  const s = await Student.findByPk(id, {
    include: [
      { model: SavingsAccount, as: "savings_account", attributes: ["balance"] },
      { model: User, as: "parents", attributes: ["id"], through: { attributes: [] } },
    ],
    transaction,
  });
  if (!s) return null;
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
}

export async function getAll(req, res) {
  const { search, level_id, class_id, status } = req.query;
  const page = Math.max(1, Number(req.query.page ?? 1));
  const perPage = Math.max(1, Number(req.query.per_page ?? 8));

  const where = {};
  if (search) {
    where[Op.or] = [
      { name: { [Op.iLike]: `%${search}%` } },
      { nisn: { [Op.iLike]: `%${search}%` } },
    ];
  }
  if (level_id) where.education_level_id = Number(level_id);
  if (class_id) where.class_id = Number(class_id);
  if (status) where.status = status;

  const total = await Student.count({ where });

  const students = await Student.findAll({
    where,
    order: [["id", "ASC"]],
    limit: perPage,
    offset: (page - 1) * perPage,
    include: [
      { model: SavingsAccount, as: "savings_account", attributes: ["balance"] },
      { model: User, as: "parents", attributes: ["id"], through: { attributes: [] } },
    ],
  });

  const data = students.map((s) => {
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

  res.json({ data, total, page, per_page: perPage });
}

export async function lookup(req, res) {
  const code = req.query.code ?? "";
  const s = await Student.findOne({
    where: {
      [Op.or]: [{ nisn: code }, { barcode_value: code }],
    },
    include: [
      { model: SavingsAccount, as: "savings_account", attributes: ["balance"] },
      { model: User, as: "parents", attributes: ["id"], through: { attributes: [] } },
    ],
  });

  if (!s) throw new ApiError(404, "Siswa tidak ditemukan");

  const parents = s.parents || [];
  const parentId = parents.length ? [...parents].sort((a, b) => Number(a.id) - Number(b.id))[0].id : null;

  res.json({
    id: s.id,
    nisn: s.nisn,
    barcode_value: s.barcode_value,
    name: s.name,
    education_level_id: s.education_level_id,
    class_id: s.class_id,
    status: s.status,
    balance: s.savings_account ? Number(s.savings_account.balance) : 0,
    parent_user_id: parentId,
  });
}

export async function create(req, res) {
  const { nisn, name, education_level_id, class_id, parent_user_id } = req.body;
  const barcode_value = req.body.barcode_value || `BC${nisn}`;

  const studentId = await sequelize.transaction(async (t) => {
    const s = await Student.create(
      {
        nisn,
        barcode_value,
        name,
        education_level_id,
        class_id: class_id || null,
      },
      { transaction: t }
    );

    await SavingsAccount.create(
      {
        student_id: s.id,
        balance: 0,
      },
      { transaction: t }
    );

    if (parent_user_id) {
      await StudentParent.create(
        {
          student_id: s.id,
          parent_user_id,
        },
        { transaction: t }
      );
    }
    return s.id;
  });

  const studentData = await fetchStudentById(studentId);
  res.json(studentData);
}

export async function update(req, res) {
  const { id } = req.params;
  const student = await Student.findByPk(id);
  if (!student) throw new ApiError(404, "Siswa tidak ditemukan");

  const allowed = ["nisn", "name", "education_level_id", "class_id", "status"];
  for (const k of allowed) {
    if (k in req.body) {
      student[k] = req.body[k];
    }
  }
  await student.save();

  if ("parent_user_id" in req.body) {
    await StudentParent.destroy({ where: { student_id: id } });
    if (req.body.parent_user_id) {
      await StudentParent.create({
        student_id: id,
        parent_user_id: req.body.parent_user_id,
      });
    }
  }

  const studentData = await fetchStudentById(id);
  res.json(studentData);
}

export async function remove(req, res) {
  const { id } = req.params;
  await Student.destroy({ where: { id } });
  res.status(204).end();
}

async function recordMigration(t, studentId, type, { to_education_level_id = null, to_class_id = null, reason = null }, actorId) {
  const s = await Student.findByPk(studentId, { transaction: t, lock: t.LOCK.UPDATE });
  if (!s) throw new ApiError(404, "Siswa tidak ditemukan");

  await StudentMigrationHistory.create(
    {
      student_id: studentId,
      migration_type: type,
      from_education_level_id: s.education_level_id,
      to_education_level_id: to_education_level_id ?? (type === "school_transfer" ? null : s.education_level_id),
      from_class_id: s.class_id,
      to_class_id,
      reason,
      actor_user_id: actorId,
    },
    { transaction: t }
  );
  return s;
}

export async function promote(req, res) {
  const { id } = req.params;
  const { to_class_id } = req.body;

  await sequelize.transaction(async (t) => {
    await recordMigration(t, id, "promotion", { to_class_id }, req.user.id);
    await Student.update({ class_id: to_class_id }, { where: { id }, transaction: t });
  });

  const updated = await fetchStudentById(id);
  res.json(updated);
}

export async function transitionLevel(req, res) {
  const { id } = req.params;
  const { to_education_level_id, to_class_id } = req.body;

  await sequelize.transaction(async (t) => {
    await recordMigration(t, id, "level_transition", { to_education_level_id, to_class_id }, req.user.id);
    await Student.update(
      { education_level_id: to_education_level_id, class_id: to_class_id },
      { where: { id }, transaction: t }
    );
  });

  const updated = await fetchStudentById(id);
  res.json(updated);
}

export async function transferOut(req, res) {
  const { id } = req.params;
  const { reason } = req.body;

  await sequelize.transaction(async (t) => {
    await recordMigration(t, id, "school_transfer", { reason }, req.user.id);
    await Student.update({ status: "transferred" }, { where: { id }, transaction: t });
  });

  const updated = await fetchStudentById(id);
  res.json(updated);
}

export async function getMigrationHistory(req, res) {
  const { id } = req.params;
  const history = await StudentMigrationHistory.findAll({
    where: { student_id: id },
    attributes: [
      "id",
      "student_id",
      "migration_type",
      "from_education_level_id",
      "to_education_level_id",
      "from_class_id",
      "to_class_id",
      "reason",
      "created_at",
    ],
    order: [["created_at", "DESC"]],
  });
  res.json(history);
}
