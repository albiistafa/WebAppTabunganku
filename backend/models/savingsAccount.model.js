import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

export const SavingsAccount = sequelize.define(
  "SavingsAccount",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    student_id: { type: DataTypes.BIGINT, allowNull: false, unique: true },
    balance: { type: DataTypes.BIGINT, defaultValue: 0 },
  },
  { tableName: "savings_accounts" }
);
