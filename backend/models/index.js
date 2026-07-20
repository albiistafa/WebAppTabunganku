import { sequelize } from "../config/database.js";
import { User } from "./user.model.js";
import { EducationLevel } from "./educationLevel.model.js";
import { ClassModel } from "./class.model.js";
import { Student } from "./student.model.js";
import { StudentParent } from "./studentParent.model.js";
import { SavingsAccount } from "./savingsAccount.model.js";
import { Transaction } from "./transaction.model.js";
import { StudentMigrationHistory } from "./studentMigrationHistory.model.js";
import { SystemLog } from "./systemLog.model.js";

// EducationLevel <-> ClassModel
EducationLevel.hasMany(ClassModel, { foreignKey: "education_level_id", as: "classes" });
ClassModel.belongsTo(EducationLevel, { foreignKey: "education_level_id", as: "education_level" });

// EducationLevel <-> Student
EducationLevel.hasMany(Student, { foreignKey: "education_level_id", as: "students" });
Student.belongsTo(EducationLevel, { foreignKey: "education_level_id", as: "education_level" });

// ClassModel <-> Student
ClassModel.hasMany(Student, { foreignKey: "class_id", as: "students" });
Student.belongsTo(ClassModel, { foreignKey: "class_id", as: "class" });

// Student <-> SavingsAccount
Student.hasOne(SavingsAccount, { foreignKey: "student_id", as: "savings_account" });
SavingsAccount.belongsTo(Student, { foreignKey: "student_id", as: "student" });

// SavingsAccount <-> Transaction
SavingsAccount.hasMany(Transaction, { foreignKey: "savings_account_id", as: "transactions" });
Transaction.belongsTo(SavingsAccount, { foreignKey: "savings_account_id", as: "savings_account" });

// User <-> Transaction (actor)
Transaction.belongsTo(User, { foreignKey: "actor_user_id", as: "actor" });

// Student <-> User (Parents through StudentParent)
Student.belongsToMany(User, { through: StudentParent, foreignKey: "student_id", otherKey: "parent_user_id", as: "parents" });
User.belongsToMany(Student, { through: StudentParent, foreignKey: "parent_user_id", otherKey: "student_id", as: "children" });

// StudentMigrationHistory <-> Student
StudentMigrationHistory.belongsTo(Student, { foreignKey: "student_id", as: "student" });

export {
  sequelize,
  User,
  EducationLevel,
  ClassModel as Class,
  Student,
  StudentParent,
  SavingsAccount,
  Transaction,
  StudentMigrationHistory,
  SystemLog,
};
