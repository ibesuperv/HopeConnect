// Disbursement.js 
import { DataTypes } from "sequelize";
import { sequelize } from "../../lib/mysql.js";
import { Project } from "./Project.js";
import { Organization } from "./Organization.js";

export const Disbursement = sequelize.define(
  "Disbursement",
  {
    id: {
      type: DataTypes.BIGINT,
      autoIncrement: true,
      primaryKey: true
    },

    project_id: {
      type: DataTypes.BIGINT,
      allowNull: false
    },

    organization_id: {
      type: DataTypes.BIGINT,
      allowNull: false
    },

    amount: {
      type: DataTypes.DECIMAL(14, 2),
      allowNull: false
    },

    remaining_amount: {
      type: DataTypes.DECIMAL(14, 2),
      allowNull: false,
      defaultValue: 0
    },

    description: {
      type: DataTypes.TEXT
    },

    status: {
      type: DataTypes.ENUM("created", "onchain", "finalized"),
      allowNull: false,
      defaultValue: "created"
    },

    onchain_tx: {
      type: DataTypes.STRING,
      allowNull: true
    },

    receipt_hash_root: {
      type: DataTypes.STRING,
      allowNull: true
    }
  },
  {
    tableName: "disbursements",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false
  }
);

Disbursement.belongsTo(Project, { foreignKey: "project_id", as: "project" });
Project.hasMany(Disbursement, { foreignKey: "project_id", as: "disbursements" });

Disbursement.belongsTo(Organization, {
  foreignKey: "organization_id",
  as: "organization"
});
