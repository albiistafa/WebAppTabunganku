import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

export const Transaction = sequelize.define(
  "Transaction",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    savings_account_id: { type: DataTypes.BIGINT, allowNull: false },
    type: { type: DataTypes.ENUM("deposit", "withdrawal"), allowNull: false },
    channel: { type: DataTypes.ENUM("manual", "barcode", "gateway"), allowNull: false },
    amount: { type: DataTypes.BIGINT, allowNull: false },
    fee: { type: DataTypes.BIGINT, defaultValue: 0 },
    balance_after: { type: DataTypes.BIGINT, allowNull: false },
    actor_user_id: { type: DataTypes.BIGINT },
    gateway_reference: { type: DataTypes.STRING(100) },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  { tableName: "transactions" }
);
