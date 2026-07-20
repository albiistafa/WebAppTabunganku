import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

export const ClassModel = sequelize.define(
  "Class",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    education_level_id: { type: DataTypes.SMALLINT, allowNull: false },
    name: { type: DataTypes.STRING(50), allowNull: false },
    academic_year: { type: DataTypes.STRING(9), allowNull: false },
  },
  { tableName: "classes" }
);
