import { Sequelize } from "sequelize";

export const sequelize = new Sequelize(
    process.env.MYSQL_DATABASE,  
    process.env.MYSQL_USER,      
    process.env.MYSQL_PASSWORD,
    {
        host: process.env.MYSQL_HOST || "localhost",
        port: process.env.MYSQL_PORT || 3306,
        dialect: "mysql",
        logging: false, 
    }
);

export const connectMySQL = async () => {
    try {
        await sequelize.authenticate();
        console.log("✅ MySQL connected successfully!");
        // await sequelize.sync({ alter: true }); 
        console.log("✅ Tables synced");
    } catch (error) {
        console.error("❌ Error connecting to MySQL:", error);
        process.exit(1);
    }
};
