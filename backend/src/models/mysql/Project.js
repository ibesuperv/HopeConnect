import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../lib/mysql.js";
import { Organization } from "./Organization.js";

export class Project extends Model {}

Project.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    organization_id: { 
        type: DataTypes.BIGINT, 
        allowNull: false,
        references: { model: Organization, key: "id" }
    },
    title: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    target_amount: { type: DataTypes.FLOAT, allowNull: false },
    collected_amount: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 }, // <-- added
    start_date: { type: DataTypes.DATE, allowNull: false },
    end_date: { type: DataTypes.DATE, allowNull: false },
    status: { 
        type: DataTypes.ENUM("planned", "active", "completed"), 
        allowNull: false, 
        defaultValue: "planned" 
    },
    
}, {
    sequelize,
    modelName: "Project",
    tableName: "projects",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false
});


Project.belongsTo(Organization, { foreignKey: "organization_id", as: "organization" });
Organization.hasMany(Project, { foreignKey: "organization_id", as: "projects" });
