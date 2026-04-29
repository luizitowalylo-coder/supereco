const mysql = require('mysql2/promise');
const config = require('./config.json');

const dbConfig = config.database;

async function initDB() {
    try {
        // Conexão inicial para criar o banco de dados caso não exista
        const connection = await mysql.createConnection({
            host: dbConfig.host,
            user: dbConfig.user,
            password: dbConfig.password
        });
        
        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\`;`);
        await connection.end();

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
