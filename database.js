const mysql = require('mysql2/promise');
const config = require('./config.json');

const dbConfig = {
    host: process.env.DB_HOST || config.database.host,
    user: process.env.DB_USER || config.database.user,
    password: process.env.DB_PASSWORD || config.database.password,
    database: process.env.DB_NAME || config.database.database,
    port: process.env.DB_PORT || config.database.port || 3306
};

async function initDB() {
    try {
        // Conexão inicial para garantir o banco de dados (se for local ou permitido pelo provedor)
        // Nota: Em provedores como PlanetScale ou Railway, o banco já costuma estar criado
        try {
            const connection = await mysql.createConnection({
                host: dbConfig.host,
                user: dbConfig.user,
                password: dbConfig.password,
                port: dbConfig.port
            });
            await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\`;`);
            await connection.end();
        } catch (e) {
            console.log("Tentativa de criação de DB ignorada ou falhou (comum em provedores cloud).");
        }

        // Conexão com o banco de dados específico
        const pool = mysql.createPool({
            ...dbConfig,
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0
        });

        // Criação da tabela de usuários
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(50) NOT NULL UNIQUE,
                password_hash VARCHAR(255) NOT NULL,
                max_level INT DEFAULT 1,
                total_score INT DEFAULT 0,
                current_lives INT DEFAULT 3,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log("Banco de dados MySQL conectado e tabelas verificadas.");
        return pool;
    } catch (error) {
        console.error("Erro ao inicializar o banco de dados:", error);
        process.exit(1);
    }
}

module.exports = initDB;
