import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

export const StudentMigrationHistory = sequelize.define(
  "StudentMigrationHistory",
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    student_id: { type: DataTypes.BIGINT, allowNull: false },
    migration_type: { type: DataTypes.ENUM("promotion", "level_transition", "school_transfer"), allowNull: false },
    from_education_level_id: { type: DataTypes.SMALLINT },
    to_education_level_id: { type: DataTypes.SMALLINT },
    from_class_id: { type: DataTypes.BIGINT },
    to_class_id: { type: DataTypes.BIGINT },
    reason: { type: DataTypes.TEXT },
    actor_user_id: { type: DataTypes.BIGINT },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  { tableName: "student_migration_history" }
);
