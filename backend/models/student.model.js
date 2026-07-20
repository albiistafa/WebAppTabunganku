import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

export const Student = sequelize.define(
  "Student",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    nisn: { type: DataTypes.STRING(20), allowNull: false, unique: true },
    barcode_value: { type: DataTypes.STRING(64), allowNull: false, unique: true },
    name: { type: DataTypes.STRING(150), allowNull: false },
    education_level_id: { type: DataTypes.SMALLINT, allowNull: false },
    class_id: { type: DataTypes.BIGINT },
    status: { type: DataTypes.ENUM("active", "transferred", "graduated", "inactive"), defaultValue: "active" },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  { tableName: "students" }
);
