import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../lib/mysql.js";
import bcrypt from "bcryptjs";

export class User extends Model {
    async comparePassword(password) {
        return await bcrypt.compare(password, this.password_hash);
    }
}

User.init({
    id: { type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true },
    username: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    password_hash: { type: DataTypes.STRING, allowNull: false },
    role: { type: DataTypes.ENUM("donor", "ngo_officer"), allowNull: false },
    mobile: { type: DataTypes.STRING, allowNull: false },
    profile_image: { type: DataTypes.STRING },
}, {
    sequelize,
    modelName: "User",
    tableName: "users",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: false,
    hooks: {
        beforeCreate: async (user) => {
            const salt = await bcrypt.genSalt(10);
            user.password_hash = await bcrypt.hash(user.password_hash, salt);
        },
        beforeUpdate: async (user) => {
            if (user.changed("password_hash")) {
                const salt = await bcrypt.genSalt(10);
                user.password_hash = await bcrypt.hash(user.password_hash, salt);
            }
        }
    }
});
