import { DataTypes } from "sequelize";
import { sequelize } from "../../lib/mysql.js";
import { User } from "./User.js";

export const Organization = sequelize.define("Organization", {
  id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false },
  registration_no: { type: DataTypes.STRING },
  address: { type: DataTypes.TEXT },
  contact_email: { type: DataTypes.STRING },
  officer_id: { type: DataTypes.BIGINT, allowNull: false },
}, {
  tableName: "organizations",
  timestamps: true,
  createdAt: "created_at",
  updatedAt: false,
});


Organization.belongsTo(User, { foreignKey: "officer_id", as: "officer" });
