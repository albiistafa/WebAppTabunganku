import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

export const SystemLog = sequelize.define(
  "SystemLog",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    message: { type: DataTypes.TEXT, allowNull: false },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  { tableName: "system_logs" }
);
