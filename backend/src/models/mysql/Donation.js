import { DataTypes } from "sequelize";
import { sequelize } from "../../lib/mysql.js";
import { User } from "./User.js";
import { Project } from "./Project.js";
import { Organization } from "./Organization.js";

export const Donation = sequelize.define("Donation", {
  id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
  donor_id: { type: DataTypes.BIGINT, allowNull: false },
  project_id: { type: DataTypes.BIGINT, allowNull: false },
  organization_id: { type: DataTypes.BIGINT, allowNull: false },
  amount: { type: DataTypes.DECIMAL(14, 2), allowNull: false },
  currency: { type: DataTypes.STRING(10), allowNull: false, defaultValue: "INR" },
  payment_ref: { type: DataTypes.STRING, allowNull: true },
  status: { type: DataTypes.ENUM("pending", "verified"), defaultValue: "pending" },
}, {
  tableName: "donations",
  timestamps: true,
  createdAt: "created_at",
  updatedAt: "updated_at", 
});


Donation.belongsTo(User, { foreignKey: "donor_id", as: "donor" });
Donation.belongsTo(Project, { foreignKey: "project_id", as: "project" });
Donation.belongsTo(Organization, { foreignKey: "organization_id", as: "organization" });
