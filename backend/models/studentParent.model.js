import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

export const StudentParent = sequelize.define(
  "StudentParent",
  {
    student_id: { type: DataTypes.BIGINT, primaryKey: true },
    parent_user_id: { type: DataTypes.BIGINT, primaryKey: true },
  },
  { tableName: "student_parent" }
);
