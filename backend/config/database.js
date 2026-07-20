import { Sequelize } from "sequelize";
import pg from "pg";
import "dotenv/config";

// Force PostgreSQL BIGINT (type 20) to parse as number in JS
pg.types.setTypeParser(20, (v) => (v === null ? null : Number(v)));

const databaseUrl = process.env.DATABASE_URL || "postgres://postgres:postgres@localhost:5432/tabunganku";

export const sequelize = new Sequelize(databaseUrl, {
  dialect: "postgres",
  dialectModule: pg,
  logging: false,
  define: {
    timestamps: false,
    underscored: true,
  },
});
