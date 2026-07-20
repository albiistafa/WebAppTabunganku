import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

export const EducationLevel = sequelize.define(
  "EducationLevel",
  {
    id: { type: DataTypes.SMALLINT, primaryKey: true, autoIncrement: true },
    code: { type: DataTypes.STRING(10), allowNull: false, unique: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    sort_order: { type: DataTypes.SMALLINT, defaultValue: 0 },
  },
  { tableName: "education_levels" }
);
