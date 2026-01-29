const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DB_PATH = path.join(__dirname, 'db.json');

app.use(cors());
app.use(express.json());

// ══════════════════════════════════════
// FUNÇÕES AUXILIARES
// ══════════════════════════════════════

function lerDB() {
    try {
        if (!fs.existsSync(DB_PATH)) {
            const dbInicial = {
                books: [],
                rentals: [],
                history: [],
                readBooks: []
            };
            fs.writeFileSync(DB_PATH, JSON.stringify(dbInicial, null, 2));
            return dbInicial;
        }
        const dados = fs.readFileSync(DB_PATH, 'utf-8');
        return JSON.parse(dados);
    } catch (erro) {
        console.error('Erro ao ler banco de dados:', erro);
        return {
            books: [],
            rentals: [],
            history: [],
            readBooks: []
        };
    }
}

function salvarDB(dados) {
    try {
        fs.writeFileSync(DB_PATH, JSON.stringify(dados, null, 2));
        return true;
    } catch (erro) {
        console.error('Erro ao salvar banco de dados:', erro);
        return false;
    }
}

function gerarId(array) {
    return array.length > 0 ? Math.max(...array.map(item => item.id)) + 1 : 1;
}

// ══════════════════════════════════════
// ENDPOINTS - BOOKS
// ══════════════════════════════════════

app.get('/books', (req, res) => {
    const db = lerDB();
    res.json(db.books || []);
});

app.get('/books/:id', (req, res) => {
    const db = lerDB();
    const id = parseInt(req.params.id);
    const livro = db.books.find(b => b.id === id);
    
    if (!livro) {
        return res.status(404).json({ erro: 'Livro não encontrado' });
    }
    
    res.json(livro);
});

app.post('/books', (req, res) => {
    const { titulo, autor, estoque, imagem } = req.body;
    
    if (!titulo || titulo.trim() === '') {
        return res.status(400).json({ erro: 'Título é obrigatório' });
    }
    
    if (!autor || autor.trim() === '') {
        return res.status(400).json({ erro: 'Autor é obrigatório' });
    }
    
    if (estoque === undefined || estoque === null || estoque < 0) {
        return res.status(400).json({ erro: 'Quantidade deve ser maior ou igual a zero' });
    }
    
    const db = lerDB();
    
    const novoLivro = {
        id: gerarId(db.books),
        titulo: titulo.trim(),
        autor: autor.trim(),
        estoque: parseInt(estoque),
        imagem: imagem && imagem.trim() !== '' ? imagem.trim() : 'https://via.placeholder.com/150x200?text=Sem+Imagem'
    };
    
    db.books.push(novoLivro);
    
    if (salvarDB(db)) {
        res.status(201).json({ mensagem: 'Livro cadastrado com sucesso', livro: novoLivro });
    } else {
        res.status(500).json({ erro: 'Erro ao salvar livro' });
    }
});

app.put('/books/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const { titulo, autor, estoque, imagem } = req.body;
    
    const db = lerDB();
    const indice = db.books.findIndex(b => b.id === id);
    
    if (indice === -1) {
        return res.status(404).json({ erro: 'Livro não encontrado' });
    }
    
    if (estoque !== undefined && estoque < 0) {
        return res.status(400).json({ erro: 'Quantidade não pode ser negativa' });
    }
    
    if (titulo !== undefined && titulo.trim() === '') {
        return res.status(400).json({ erro: 'Título não pode ser vazio' });
    }
    
    if (autor !== undefined && autor.trim() === '') {
        return res.status(400).json({ erro: 'Autor não pode ser vazio' });
    }
    
    if (titulo !== undefined) db.books[indice].titulo = titulo.trim();
    if (autor !== undefined) db.books[indice].autor = autor.trim();
    if (estoque !== undefined) db.books[indice].estoque = parseInt(estoque);
    if (imagem !== undefined) {
        db.books[indice].imagem = imagem.trim() !== '' ? imagem.trim() : 'https://via.placeholder.com/150x200?text=Sem+Imagem';
    }
    
    if (salvarDB(db)) {
        res.json({ mensagem: 'Livro atualizado com sucesso', livro: db.books[indice] });
    } else {
        res.status(500).json({ erro: 'Erro ao atualizar livro' });
    }
});

app.delete('/books/:id', (req, res) => {
    const id = parseInt(req.params.id);
    
    const db = lerDB();
    
    const alugueisAtivos = db.rentals.filter(r => r.livroId === id && !r.devolvido);
    if (alugueisAtivos.length > 0) {
        return res.status(400).json({ erro: 'Não é possível excluir livro com aluguéis ativos' });
    }
    
    const indice = db.books.findIndex(b => b.id === id);
    
    if (indice === -1) {
        return res.status(404).json({ erro: 'Livro não encontrado' });
    }
    
    db.books.splice(indice, 1);
    
    if (salvarDB(db)) {
        res.json({ mensagem: 'Livro excluído com sucesso' });
    } else {
        res.status(500).json({ erro: 'Erro ao excluir livro' });
    }
});

// ══════════════════════════════════════
// ENDPOINTS - RENTALS
// ══════════════════════════════════════

app.get('/rentals', (req, res) => {
    const db = lerDB();
    
    // Retorna TODOS os rentals (ativos e devolvidos)
    const alugueisComDetalhes = db.rentals.map(aluguel => {
        const livro = db.books.find(b => b.id === aluguel.livroId);
        return {
            ...aluguel,
            status: aluguel.status || 'lendo',
            livroTitulo: livro ? livro.titulo : 'Livro não encontrado',
            livroAutor: livro ? livro.autor : ''
        };
    });
    
    res.json(alugueisComDetalhes);
});

app.post('/rentals', (req, res) => {
    const { livroId } = req.body;
    
    if (!livroId) {
        return res.status(400).json({ erro: 'ID do livro é obrigatório' });
    }
    
    const db = lerDB();
    const livro = db.books.find(b => b.id === parseInt(livroId));
    
    if (!livro) {
        return res.status(404).json({ erro: 'Livro não encontrado' });
    }
    
    if (livro.estoque <= 0) {
        return res.status(400).json({ erro: 'Livro sem estoque disponível' });
    }
    
    livro.estoque--;
    
    const novoAluguel = {
        id: gerarId(db.rentals),
        livroId: parseInt(livroId),
        dataAluguel: new Date().toISOString(),
        dataDevolucao: null,
        devolvido: false,
        status: 'lendo'
    };
    
    db.rentals.push(novoAluguel);
    
    if (salvarDB(db)) {
        res.status(201).json({
            mensagem: 'Livro alugado com sucesso',
            aluguel: {
                ...novoAluguel,
                livroTitulo: livro.titulo
            }
        });
    } else {
        res.status(500).json({ erro: 'Erro ao registrar aluguel' });
    }
});

app.delete('/rentals/:id', (req, res) => {
    const id = parseInt(req.params.id);
    
    const db = lerDB();
    const aluguel = db.rentals.find(r => r.id === id);
    
    if (!aluguel) {
        return res.status(404).json({ erro: 'Aluguel não encontrado' });
    }
    
    if (aluguel.devolvido) {
        return res.status(400).json({ erro: 'Este aluguel já foi devolvido' });
    }
    
    const livro = db.books.find(b => b.id === aluguel.livroId);
    
    if (!livro) {
        return res.status(404).json({ erro: 'Livro não encontrado' });
    }
    
    livro.estoque++;
    
    const dataDevolucao = new Date().toISOString();
    
    const registroHistorico = {
        id: gerarId(db.history),
        livroId: aluguel.livroId,
        livroTitulo: livro.titulo,
        livroAutor: livro.autor,
        status: 'concluído',
        dataAluguel: aluguel.dataAluguel,
        dataDevolucao: dataDevolucao
    };
    
    db.history.push(registroHistorico);
    
    const indiceAluguel = db.rentals.findIndex(r => r.id === id);
    db.rentals.splice(indiceAluguel, 1);
    
    if (salvarDB(db)) {
        res.json({
            mensagem: 'Livro devolvido com sucesso',
            historico: registroHistorico
        });
    } else {
        res.status(500).json({ erro: 'Erro ao registrar devolução' });
    }
});

// ══════════════════════════════════════
// ENDPOINTS - HISTORY
// ══════════════════════════════════════

app.get('/history', (req, res) => {
    const db = lerDB();
    
    const historicoCompleto = db.history.map(item => {
        const livro = db.books.find(b => b.id === item.livroId);
        return {
            ...item,
            status: item.status || 'concluído',
            livroTitulo: livro ? livro.titulo : item.livroTitulo || 'Livro não encontrado',
            livroAutor: livro ? livro.autor : item.livroAutor || ''
        };
    });
    
    res.json(historicoCompleto);
});

app.post('/history', (req, res) => {
    const { livroId, livroTitulo, livroAutor, status, dataAluguel, dataDevolucao } = req.body;
    
    const statusValidos = ['lendo', 'concluído', 'querendo'];
    const statusFinal = status && statusValidos.includes(status) ? status : 'concluído';
    
    const db = lerDB();
    
    let titulo = livroTitulo;
    let autor = livroAutor;
    
    if (livroId) {
        const livro = db.books.find(b => b.id === parseInt(livroId));
        if (livro) {
            titulo = livro.titulo;
            autor = livro.autor;
        }
    }
    
    const dataFinalDevolucao = dataDevolucao || new Date().toISOString();
    
    const novoHistorico = {
        id: gerarId(db.history),
        livroId: livroId ? parseInt(livroId) : null,
        livroTitulo: titulo || 'Sem título',
        livroAutor: autor || 'Sem autor',
        status: statusFinal,
        dataAluguel: dataAluguel || new Date().toISOString(),
        dataDevolucao: dataFinalDevolucao
    };
    
    db.history.push(novoHistorico);
    
    if (salvarDB(db)) {
        res.status(201).json({ mensagem: 'Adicionado ao histórico com sucesso', historico: novoHistorico });
    } else {
        res.status(500).json({ erro: 'Erro ao adicionar histórico' });
    }
});

app.put('/history/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const { status, dataDevolucao } = req.body;
    
    const statusValidos = ['lendo', 'concluído', 'querendo'];
    if (status && !statusValidos.includes(status)) {
        return res.status(400).json({ erro: 'Status inválido. Use: lendo, concluído ou querendo' });
    }
    
    const db = lerDB();
    const indice = db.history.findIndex(h => h.id === id);
    
    if (indice === -1) {
        return res.status(404).json({ erro: 'Registro de histórico não encontrado' });
    }
    
    if (status) db.history[indice].status = status;
    if (dataDevolucao !== undefined) db.history[indice].dataDevolucao = dataDevolucao;
    
    if (salvarDB(db)) {
        res.json({ mensagem: 'Histórico atualizado com sucesso', historico: db.history[indice] });
    } else {
        res.status(500).json({ erro: 'Erro ao atualizar histórico' });
    }
});

app.delete('/history/:id', (req, res) => {
    const id = parseInt(req.params.id);
    
    const db = lerDB();
    const indice = db.history.findIndex(h => h.id === id);
    
    if (indice === -1) {
        return res.status(404).json({ erro: 'Registro de histórico não encontrado' });
    }
    
    db.history.splice(indice, 1);
    
    if (salvarDB(db)) {
        res.json({ mensagem: 'Registro removido do histórico com sucesso' });
    } else {
        res.status(500).json({ erro: 'Erro ao remover histórico' });
    }
});

// ══════════════════════════════════════
// ENDPOINTS - READ BOOKS
// ══════════════════════════════════════

app.get('/readBooks', (req, res) => {
    const db = lerDB();
    
    if (!db.readBooks) {
        db.readBooks = [];
    }
    
    res.json({
        total: db.readBooks.length,
        livros: db.readBooks
    });
});

app.post('/readBooks', (req, res) => {
    const { nome, autor } = req.body;
    
    if (!nome || nome.trim() === '') {
        return res.status(400).json({ erro: 'Nome do livro é obrigatório' });
    }
    
    const db = lerDB();
    
    if (!db.readBooks) {
        db.readBooks = [];
    }
    
    const novoLivroLido = {
        id: gerarId(db.readBooks),
        nome: nome.trim(),
        autor: autor && autor.trim() !== '' ? autor.trim() : 'Autor não informado',
        dataAdicao: new Date().toISOString()
    };
    
    db.readBooks.push(novoLivroLido);
    
    if (salvarDB(db)) {
        res.status(201).json({
            mensagem: 'Livro adicionado à lista de lidos com sucesso',
            livro: novoLivroLido,
            total: db.readBooks.length
        });
    } else {
        res.status(500).json({ erro: 'Erro ao adicionar livro lido' });
    }
});

app.delete('/readBooks/:id', (req, res) => {
    const id = parseInt(req.params.id);
    
    const db = lerDB();
    
    if (!db.readBooks) {
        db.readBooks = [];
    }
    
    const indice = db.readBooks.findIndex(l => l.id === id);
    
    if (indice === -1) {
        return res.status(404).json({ erro: 'Livro não encontrado na lista de lidos' });
    }
    
    db.readBooks.splice(indice, 1);
    
    if (salvarDB(db)) {
        res.json({
            mensagem: 'Livro removido da lista de lidos com sucesso',
            total: db.readBooks.length
        });
    } else {
        res.status(500).json({ erro: 'Erro ao remover livro lido' });
    }
});

// ══════════════════════════════════════
// INICIALIZAÇÃO DO SERVIDOR
// ══════════════════════════════════════

app.listen(PORT, () => {
    console.log('════════════════════════════════════════');
    console.log('  📚 BIBLIOTECA DIGITAL - SERVIDOR API');
    console.log('════════════════════════════════════════');
    console.log(`  ✅ Servidor rodando na porta ${PORT}`);
    console.log(`  🌐 URL: http://localhost:${PORT}`);
    console.log('════════════════════════════════════════');
});