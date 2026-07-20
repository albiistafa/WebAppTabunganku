import { SystemLog } from "../models/index.js";

export async function getLogs(_req, res) {
  const logs = await SystemLog.findAll({
    attributes: ["id", "message", "created_at"],
    order: [["created_at", "DESC"]],
  });
  res.json(logs);
}
