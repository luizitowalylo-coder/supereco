const express = require('express');
const session = require('express-session');
const bcrypt = require('bcrypt');
const cors = require('cors');
const path = require('path');
const initDB = require('./database');
const config = require('./config.json');

const app = express();
const PORT = process.env.PORT || config.server.port;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
    secret: 'supereco-secret-key-2026',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 1000 * 60 * 60 * 24 } // 24 hours
}));

let dbPool;

// Rotas de Autenticação
app.post('/api/register', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Usuário e senha são obrigatórios' });

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const [result] = await dbPool.query(
            'INSERT INTO users (username, password_hash) VALUES (?, ?)',
            [username, hashedPassword]
        );
        req.session.userId = result.insertId;
        req.session.username = username;
        res.status(201).json({ message: 'Conta criada com sucesso', user: { 
            id: result.insertId, 
            username, 
            max_level: 1,
            total_score: 0,
            current_lives: 3
        } });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            res.status(409).json({ error: 'Nome de usuário já existe' });
        } else {
            console.error(error);
            res.status(500).json({ error: 'Erro no servidor' });
        }
    }
});

app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Usuário e senha são obrigatórios' });

    try {
        const [rows] = await dbPool.query('SELECT * FROM users WHERE username = ?', [username]);
        const user = rows[0];

        if (user && await bcrypt.compare(password, user.password_hash)) {
            req.session.userId = user.id;
            req.session.username = user.username;
            res.json({ message: 'Login bem-sucedido', user: { 
                id: user.id, 
                username: user.username, 
                max_level: user.max_level,
                total_score: user.total_score,
                current_lives: user.current_lives
            } });
        } else {
            res.status(401).json({ error: 'Credenciais inválidas' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro no servidor' });
    }
});

app.post('/api/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) return res.status(500).json({ error: 'Erro ao sair da conta' });
        res.json({ message: 'Sessão encerrada' });
    });
});

app.get('/api/session', async (req, res) => {
    if (req.session.userId) {
        try {
            const [rows] = await dbPool.query('SELECT id, username, max_level, total_score, current_lives FROM users WHERE id = ?', [req.session.userId]);
            if (rows.length > 0) {
                res.json({ authenticated: true, user: rows[0] });
            } else {
                res.json({ authenticated: false });
            }
        } catch(e) {
            res.status(500).json({ error: 'Erro no servidor' });
        }
    } else {
        res.json({ authenticated: false });
    }
});

// Rotas de Progresso
app.post('/api/progress', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Não autorizado' });
    
    const { level, score } = req.body;
    
    try {
        await dbPool.query(
            'UPDATE users SET max_level = GREATEST(max_level, ?), total_score = total_score + ? WHERE id = ?',
            [level || 1, score || 0, req.session.userId]
        );
        res.json({ message: 'Progresso salvo' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro ao salvar progresso' });
    }
});

app.post('/api/save-health', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Não autorizado' });
    
    const { current_lives } = req.body;
    
    try {
        await dbPool.query(
            'UPDATE users SET current_lives = ? WHERE id = ?',
            [current_lives, req.session.userId]
        );
        res.json({ message: 'Saúde salva' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro ao salvar saúde' });
    }
});

app.get('/api/ranking', async (req, res) => {
    try {
        const [rows] = await dbPool.query(
            'SELECT username, total_score FROM users ORDER BY total_score DESC LIMIT 10'
        );
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro ao buscar ranking' });
    }
});

// Inicialização
initDB().then(pool => {
    dbPool = pool;
    app.listen(PORT, () => {
        console.log(`Servidor SuperEco rodando na porta ${PORT}`);
        console.log(`Acesse: http://localhost:${PORT}`);
    });
});
