const API_URL = 'http://localhost:3000';
const SENHA_FUNCIONARIO = 'adm001';

let modoAtual = 'usuario';
let livrosCache = [];
let alugueisCache = [];
let historicoCache = [];
let livrosLidosCache = [];

// ══════════════════════════════════════
// INICIALIZAÇÃO
// ══════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
    inicializarEventos();
    restaurarEstadoAcordeoes();
    carregarModoInicial();
});

function inicializarEventos() {
    document.getElementById('btn-modo-usuario').addEventListener('click', () => alternarModo('usuario'));
    document.getElementById('btn-modo-funcionario').addEventListener('click', () => alternarModo('funcionario'));
    
    document.getElementById('form-login').addEventListener('submit', fazerLogin);
    document.getElementById('toggle-senha').addEventListener('change', toggleSenha);
    
    document.getElementById('form-buscar-livros').addEventListener('submit', buscarLivros);
    document.getElementById('form-adicionar-lido').addEventListener('submit', adicionarLivroLido);
    
    document.getElementById('form-adicionar-livro').addEventListener('submit', adicionarLivro);
    
    document.querySelectorAll('.accordion-titulo').forEach(titulo => {
        titulo.addEventListener('click', toggleAcordeon);
    });
}

function carregarModoInicial() {
    alternarModo('usuario');
}

// ══════════════════════════════════════
// CONTROLE DE MODOS
// ══════════════════════════════════════

function alternarModo(modo) {
    modoAtual = modo;
    
    const loginFuncionario = document.getElementById('login-funcionario');
    const usuarioArea = document.getElementById('usuario-area');
    const funcionarioArea = document.getElementById('funcionario-area');
    
    const btnUsuario = document.getElementById('btn-modo-usuario');
    const btnFuncionario = document.getElementById('btn-modo-funcionario');
    
    if (modo === 'usuario') {
        loginFuncionario.classList.add('oculto');
        usuarioArea.classList.remove('oculto');
        funcionarioArea.classList.add('oculto');
        
        btnUsuario.classList.add('ativo');
        btnFuncionario.classList.remove('ativo');
        
        carregarDadosUsuario();
    } else {
        // Resetar tentativas ao entrar no modo funcionário
        tentativasRestantes = 3;
        bloqueadoAte = null;
        document.getElementById('mensagem-erro-login').textContent = '';
        document.querySelector('#form-login button[type="submit"]').disabled = false;
        
        loginFuncionario.classList.remove('oculto');
        usuarioArea.classList.add('oculto');
        funcionarioArea.classList.add('oculto');
        
        btnUsuario.classList.remove('ativo');
        btnFuncionario.classList.add('ativo');
    }
}
// Variáveis de controle de tentativas
let tentativasRestantes = 3;
let bloqueadoAte = null;

function fazerLogin(e) {
    e.preventDefault();
    
    const senha = document.getElementById('senha-funcionario').value;
    const mensagemErro = document.getElementById('mensagem-erro-login');
    const btnEntrar = document.querySelector('#form-login button[type="submit"]');
    
    // Verificar se está bloqueado
    if (bloqueadoAte && new Date() < bloqueadoAte) {
        const segundosRestantes = Math.ceil((bloqueadoAte - new Date()) / 1000);
        mensagemErro.textContent = `Aguarde ${segundosRestantes} segundos para tentar novamente`;
        mensagemErro.style.color = 'red';
        return;
    }
    
    // Se o bloqueio expirou, resetar para 1 tentativa
    if (bloqueadoAte && new Date() >= bloqueadoAte) {
        tentativasRestantes = 1;
        bloqueadoAte = null;
    }
    
    if (senha === SENHA_FUNCIONARIO) {
        // Login bem-sucedido - resetar tentativas
        tentativasRestantes = 3;
        bloqueadoAte = null;
        
        document.getElementById('login-funcionario').classList.add('oculto');
        document.getElementById('funcionario-area').classList.remove('oculto');
        document.getElementById('senha-funcionario').value = '';
        mensagemErro.textContent = '';
        
        carregarDadosFuncionario();
    } else {
        // Senha incorreta
        tentativasRestantes--;
        
        if (tentativasRestantes > 0) {
            mensagemErro.textContent = `Senha incorreta. ${tentativasRestantes} tentativa(s) restante(s)`;
            mensagemErro.style.color = 'red';
        } else {
            // Bloquear por 30 segundos
            bloqueadoAte = new Date(Date.now() + 30000);
            mensagemErro.textContent = 'Muitas tentativas incorretas. Aguarde 30 segundos.';
            mensagemErro.style.color = 'red';
            btnEntrar.disabled = true;
            
            // Iniciar contagem regressiva
            const intervalo = setInterval(() => {
                if (bloqueadoAte && new Date() < bloqueadoAte) {
                    const segundosRestantes = Math.ceil((bloqueadoAte - new Date()) / 1000);
                    mensagemErro.textContent = `Aguarde ${segundosRestantes} segundos para tentar novamente`;
                } else {
                    clearInterval(intervalo);
                    mensagemErro.textContent = 'Você pode tentar novamente (1 tentativa disponível)';
                    mensagemErro.style.color = '#f39c12';
                    btnEntrar.disabled = false;
                    tentativasRestantes = 1;
                }
            }, 1000);
        }
    }
}
function toggleSenha(e) {
    const campoSenha = document.getElementById('senha-funcionario');
    if (e.target.checked) {
        campoSenha.type = 'text';
    } else {
        campoSenha.type = 'password';
    }
}

// ══════════════════════════════════════
// ACORDEÃO
// ══════════════════════════════════════

function toggleAcordeon(e) {
    const titulo = e.currentTarget;
    const acordeonNome = titulo.dataset.accordion;
    const conteudo = titulo.nextElementSibling;
    
    const estaAberto = conteudo.classList.contains('aberto');
    
    if (estaAberto) {
        conteudo.classList.remove('aberto');
        salvarEstadoAcordeon(acordeonNome, false);
    } else {
        conteudo.classList.add('aberto');
        salvarEstadoAcordeon(acordeonNome, true);
    }
}

function salvarEstadoAcordeon(nome, aberto) {
    const estados = JSON.parse(localStorage.getItem('acordeoesAbertos') || '{}');
    estados[nome] = aberto;
    localStorage.setItem('acordeoesAbertos', JSON.stringify(estados));
}

function restaurarEstadoAcordeoes() {
    const estados = JSON.parse(localStorage.getItem('acordeoesAbertos') || '{}');
    
    Object.keys(estados).forEach(acordeonNome => {
        if (estados[acordeonNome]) {
            const titulo = document.querySelector(`[data-accordion="${acordeonNome}"]`);
            if (titulo) {
                const conteudo = titulo.nextElementSibling;
                conteudo.classList.add('aberto');
            }
        }
    });
}

// ══════════════════════════════════════
// MODO USUÁRIO - CARREGAR DADOS
// ══════════════════════════════════════

async function carregarDadosUsuario() {
    await carregarLivros();
    await carregarAlugueis();
    await carregarHistorico();
    await carregarLivrosLidos();
}

async function carregarLivros() {
    try {
        const response = await fetch(`${API_URL}/books`);
        livrosCache = await response.json();
    } catch (erro) {
        console.error('Erro ao carregar livros:', erro);
        livrosCache = [];
    }
}

async function carregarAlugueis() {
    try {
        const response = await fetch(`${API_URL}/rentals`);
        const todosAlugueis = await response.json();
        // FILTRO CRÍTICO: apenas aluguéis NÃO devolvidos
        alugueisCache = todosAlugueis.filter(a => a.devolvido === false);
        renderizarAlugueis();
    } catch (erro) {
        console.error('Erro ao carregar aluguéis:', erro);
        alugueisCache = [];
        renderizarAlugueis();
    }
}

async function carregarHistorico() {
    try {
        const response = await fetch(`${API_URL}/history`);
        historicoCache = await response.json();
        renderizarHistorico();
    } catch (erro) {
        console.error('Erro ao carregar histórico:', erro);
        historicoCache = [];
        renderizarHistorico();
    }
}

async function carregarLivrosLidos() {
    try {
        const response = await fetch(`${API_URL}/readBooks`);
        
        if (!response.ok) {
            throw new Error('Erro ao buscar livros lidos');
        }
        
        const dados = await response.json();
        
        // Validação da estrutura da resposta
        if (dados && typeof dados === 'object') {
            livrosLidosCache = dados.livros || [];
        } else {
            livrosLidosCache = [];
        }
        
        renderizarLivrosLidos();
    } catch (erro) {
        console.error('Erro ao carregar livros lidos:', erro);
        livrosLidosCache = [];
        renderizarLivrosLidosErro();
    }
}
function renderizarLivrosLidosErro() {
    const total = document.getElementById('total-livros-lidos');
    const container = document.getElementById('lista-livros-lidos');
    
    total.textContent = '📖 Total de livros lidos: 0';
    container.innerHTML = '<p class="mensagem-erro">Erro ao carregar lista de livros lidos. Tente novamente mais tarde.</p>';
}

// ══════════════════════════════════════
// MODO USUÁRIO - BUSCAR LIVROS
// ══════════════════════════════════════

async function buscarLivros(e) {
    e.preventDefault();
    
    const termo = document.getElementById('busca-usuario').value.toLowerCase().trim();
    const container = document.getElementById('resultados-busca');
    
    if (termo === '') {
        container.innerHTML = '<p class="mensagem-info">Digite algo para buscar</p>';
        return;
    }
    
    await carregarLivros();
    
    const resultados = livrosCache.filter(livro => {
        const titulo = livro.titulo.toLowerCase();
        const autor = livro.autor.toLowerCase();
        const codigo = livro.id.toString();
        
        return titulo.includes(termo) || autor.includes(termo) || codigo.includes(termo);
    });
    
    if (resultados.length === 0) {
        container.innerHTML = '<p class="mensagem-info">Nenhum livro encontrado</p>';
        return;
    }
    
    let html = '<div class="grid-livros">';
    
    resultados.forEach(livro => {
        const disponivel = livro.estoque > 0;
        
        html += `
            <div class="card-livro">
                <img src="${livro.imagem}" alt="${livro.titulo}">
                <h4>${livro.titulo}</h4>
                <p class="autor">${livro.autor}</p>
                <p class="estoque ${disponivel ? 'disponivel' : 'indisponivel'}">
                    ${disponivel ? `${livro.estoque} disponível(is)` : 'Indisponível'}
                </p>
                ${disponivel ? `<button class="primario" onclick="alugarLivro(${livro.id})">Alugar</button>` : ''}
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
}

async function alugarLivro(livroId) {
    try {
        const response = await fetch(`${API_URL}/rentals`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ livroId })
        });
        
        const dados = await response.json();
        
        if (response.ok) {
            alert('Livro alugado com sucesso!');
            await carregarLivros();
            await carregarAlugueis();
            document.getElementById('form-buscar-livros').dispatchEvent(new Event('submit'));
        } else {
            alert(dados.erro || 'Erro ao alugar livro');
        }
    } catch (erro) {
        console.error('Erro ao alugar livro:', erro);
        alert('Erro ao alugar livro');
    }
}

// ══════════════════════════════════════
// MODO USUÁRIO - MEUS ALUGUÉIS
// ══════════════════════════════════════

function renderizarAlugueis() {
    const container = document.getElementById('lista-alugueis-usuario');
    
    if (alugueisCache.length === 0) {
        container.innerHTML = '<p class="mensagem-info">Você não possui livros alugados no momento</p>';
        return;
    }
    
    let html = '<div class="lista-alugueis">';
    
    alugueisCache.forEach(aluguel => {
        const status = aluguel.status || 'lendo';
        const dataAluguel = new Date(aluguel.dataAluguel).toLocaleDateString('pt-BR');
        
        html += `
            <div class="item-aluguel">
                <div class="info-aluguel">
                    <h4>${aluguel.livroTitulo}</h4>
                    <p>Autor: ${aluguel.livroAutor}</p>
                    <p>Alugado em: ${dataAluguel}</p>
                    <p>Status: <span class="badge badge-${status}">${status}</span></p>
                </div>
                <div class="acoes-aluguel">
                    <button class="secundario" onclick="devolverLivro(${aluguel.id})">Devolver</button>
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
}

async function devolverLivro(aluguelId) {
    if (!confirm('Deseja realmente devolver este livro?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/rentals/${aluguelId}`, {
            method: 'DELETE'
        });
        
        const dados = await response.json();
        
        if (response.ok) {
            alert('Livro devolvido com sucesso!');
            await carregarAlugueis();
            await carregarHistorico();
            await carregarLivros();
        } else {
            alert(dados.erro || 'Erro ao devolver livro');
        }
    } catch (erro) {
        console.error('Erro ao devolver livro:', erro);
        alert('Erro ao devolver livro');
    }
}

// ══════════════════════════════════════
// MODO USUÁRIO - HISTÓRICO
// ══════════════════════════════════════
function renderizarHistorico() {
    const container = document.getElementById('historico-tabela');
    
    if (historicoCache.length === 0) {
        container.innerHTML = '<p class="mensagem-info">Seu histórico está vazio</p>';
        return;
    }
    
    let html = '<div class="tabela-historico">';
    html += '<table>';
    html += '<thead><tr><th>Livro</th><th>Autor</th><th>Alugado em</th><th>Devolvido em</th><th>Status</th><th>Ações</th></tr></thead>';
    html += '<tbody>';
    
    historicoCache.forEach(item => {
        const status = item.status || 'concluído';
        const dataAluguel = new Date(item.dataAluguel).toLocaleDateString('pt-BR');
        
        // ← VALIDAÇÃO CRÍTICA: se não tem data de devolução, NÃO renderiza
        if (!item.dataDevolucao) {
            console.error('Item de histórico sem data de devolução:', item);
            return; // pula este item
        }
        
        const dataDevolucao = new Date(item.dataDevolucao).toLocaleDateString('pt-BR');
        
        html += `
            <tr>
                <td>${item.livroTitulo}</td>
                <td>${item.livroAutor}</td>
                <td>${dataAluguel}</td>
                <td>${dataDevolucao}</td>
                <td><span class="badge badge-${status}">${status}</span></td>
                <td>
                    <select onchange="alterarStatusHistorico(${item.id}, this.value)" class="select-status">
                        <option value="">Alterar status</option>
                        <option value="lendo" ${status === 'lendo' ? 'selected' : ''}>Lendo</option>
                        <option value="concluído" ${status === 'concluído' ? 'selected' : ''}>Concluído</option>
                        <option value="querendo" ${status === 'querendo' ? 'selected' : ''}>Querendo</option>
                    </select>
                </td>
            </tr>
        `;
    });
    
    html += '</tbody></table></div>';
    container.innerHTML = html;
}

async function alterarStatusHistorico(historicoId, novoStatus) {
    if (!novoStatus) return;
    
    try {
        const response = await fetch(`${API_URL}/history/${historicoId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: novoStatus })
        });
        
        const dados = await response.json();
        
        if (response.ok) {
            // Atualizar o cache local ANTES de re-renderizar
            const indice = historicoCache.findIndex(h => h.id === historicoId);
            if (indice !== -1) {
                historicoCache[indice].status = novoStatus;
            }
            // Re-renderizar com o cache já atualizado
            renderizarHistorico();
        } else {
            alert(dados.erro || 'Erro ao alterar status');
            // Re-renderizar com os dados antigos em caso de erro
            renderizarHistorico();
        }
    } catch (erro) {
        console.error('Erro ao alterar status:', erro);
        alert('Erro ao alterar status');
        // Re-renderizar com os dados antigos em caso de erro
        renderizarHistorico();
    }
}

// ══════════════════════════════════════
// MODO USUÁRIO - LIVROS LIDOS
// ══════════════════════════════════════
function renderizarLivrosLidos() {
    const total = document.getElementById('total-livros-lidos');
    const container = document.getElementById('lista-livros-lidos');
    
    total.textContent = `📖 Total de livros lidos: ${livrosLidosCache.length}`;
    
    if (livrosLidosCache.length === 0) {
        container.innerHTML = '<p class="mensagem-info">Você ainda não adicionou nenhum livro à lista</p>';
        return;
    }
    
    let html = '<div class="lista-livros-lidos">';
    
    livrosLidosCache.forEach(livro => {
        const nomeExibicao = livro.nome || 'Sem título';
        const autorExibicao = livro.autor || 'Autor não informado';
        
        html += `
            <div class="item-livro-lido">
                <div class="info-livro-lido">
                    <h4>${nomeExibicao}</h4>
                    <p>${autorExibicao}</p>
                </div>
                <button class="btn-remover" onclick="removerLivroLido(${livro.id})">✕</button>
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
}

async function adicionarLivroLido(e) {
    e.preventDefault();
    
    const nome = document.getElementById('nome-livro-lido').value.trim();
    const autor = document.getElementById('autor-livro-lido').value.trim();
    
    if (!nome) {
        alert('Digite o nome do livro');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/readBooks`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nome, autor })
        });
        
        if (response.ok) {
            document.getElementById('nome-livro-lido').value = '';
            document.getElementById('autor-livro-lido').value = '';
            await carregarLivrosLidos();
        } else {
            const dados = await response.json();
            alert(dados.erro || 'Erro ao adicionar livro');
        }
    } catch (erro) {
        console.error('Erro ao adicionar livro lido:', erro);
        alert('Erro ao adicionar livro');
    }
}

async function removerLivroLido(livroId) {
    if (!confirm('Deseja realmente remover este livro da lista?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/readBooks/${livroId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            await carregarLivrosLidos();
        } else {
            const dados = await response.json();
            alert(dados.erro || 'Erro ao remover livro');
        }
    } catch (erro) {
        console.error('Erro ao remover livro lido:', erro);
        alert('Erro ao remover livro');
    }
}

// ══════════════════════════════════════
// MODO FUNCIONÁRIO - CARREGAR DADOS
// ══════════════════════════════════════

async function carregarDadosFuncionario() {
    await carregarAcervo();
    await carregarEmprestimos();
}

async function carregarAcervo() {
    try {
        const response = await fetch(`${API_URL}/books`);
        livrosCache = await response.json();
        renderizarAcervo();
    } catch (erro) {
        console.error('Erro ao carregar acervo:', erro);
        livrosCache = [];
    }
}

async function carregarEmprestimos() {
    try {
        const response = await fetch(`${API_URL}/rentals`);
        const todosAlugueis = await response.json();
        alugueisCache = todosAlugueis;
        renderizarEmprestimos();
    } catch (erro) {
        console.error('Erro ao carregar empréstimos:', erro);
        alugueisCache = [];
    }
}

// ══════════════════════════════════════
// MODO FUNCIONÁRIO - ACERVO
// ══════════════════════════════════════

function renderizarAcervo() {
    const container = document.getElementById('lista-acervo');
    
    if (livrosCache.length === 0) {
        container.innerHTML = '<p class="mensagem-info">Nenhum livro cadastrado</p>';
        return;
    }
    
    let html = '<div class="grid-acervo">';
    
    livrosCache.forEach(livro => {
        html += `
            <div class="card-acervo">
                <img src="${livro.imagem}" alt="${livro.titulo}">
                <h4>${livro.titulo}</h4>
                <p class="autor">${livro.autor}</p>
                <p class="estoque">Estoque: ${livro.estoque}</p>
                <div class="acoes-card">
                    <button class="secundario" onclick="editarLivro(${livro.id})">Editar</button>
                    <button class="btn-remover" onclick="excluirLivro(${livro.id})">Excluir</button>
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
}

async function adicionarLivro(e) {
    e.preventDefault();
    
    const titulo = document.getElementById('titulo-livro').value.trim();
    const autor = document.getElementById('autor-livro').value.trim();
    const quantidade = parseInt(document.getElementById('quantidade-livro').value);
    const imagem = document.getElementById('imagem-livro').value.trim();
    
    if (!titulo || !autor) {
        alert('Preencha todos os campos obrigatórios');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/books`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ titulo, autor, estoque: quantidade, imagem })
        });
        
        if (response.ok) {
            alert('Livro adicionado com sucesso!');
            document.getElementById('form-adicionar-livro').reset();
            await carregarAcervo();
        } else {
            const dados = await response.json();
            alert(dados.erro || 'Erro ao adicionar livro');
        }
    } catch (erro) {
        console.error('Erro ao adicionar livro:', erro);
        alert('Erro ao adicionar livro');
    }
}

async function editarLivro(livroId) {
    const livro = livrosCache.find(l => l.id === livroId);
    if (!livro) return;
    
    const novoEstoque = prompt('Nova quantidade em estoque:', livro.estoque);
    
    if (novoEstoque === null) return;
    
    const quantidade = parseInt(novoEstoque);
    
    if (isNaN(quantidade) || quantidade < 0) {
        alert('Quantidade inválida');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/books/${livroId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ estoque: quantidade })
        });
        
        if (response.ok) {
            alert('Livro atualizado com sucesso!');
            await carregarAcervo();
        } else {
            const dados = await response.json();
            alert(dados.erro || 'Erro ao atualizar livro');
        }
    } catch (erro) {
        console.error('Erro ao atualizar livro:', erro);
        alert('Erro ao atualizar livro');
    }
}

async function excluirLivro(livroId) {
    if (!confirm('Deseja realmente excluir este livro?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/books/${livroId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            alert('Livro excluído com sucesso!');
            await carregarAcervo();
        } else {
            const dados = await response.json();
            alert(dados.erro || 'Erro ao excluir livro');
        }
    } catch (erro) {
        console.error('Erro ao excluir livro:', erro);
        alert('Erro ao excluir livro');
    }
}

// ══════════════════════════════════════
// MODO FUNCIONÁRIO - EMPRÉSTIMOS
// ══════════════════════════════════════

function renderizarEmprestimos() {
    const container = document.getElementById('lista-emprestimos');
    
    const ativos = alugueisCache.filter(a => !a.devolvido);
    const devolvidos = alugueisCache.filter(a => a.devolvido);
    
    let html = '<div class="emprestimos-container">';
    
    html += '<h4>Empréstimos Ativos</h4>';
    
    if (ativos.length === 0) {
        html += '<p class="mensagem-info">Nenhum empréstimo ativo</p>';
    } else {
        html += '<div class="lista-emprestimos">';
        
        ativos.forEach(aluguel => {
            const status = aluguel.status || 'lendo';
            const dataAluguel = new Date(aluguel.dataAluguel).toLocaleDateString('pt-BR');
            
            html += `
                <div class="item-emprestimo">
                    <div class="info-emprestimo">
                        <h4>${aluguel.livroTitulo}</h4>
                        <p>Autor: ${aluguel.livroAutor}</p>
                        <p>Alugado em: ${dataAluguel}</p>
                        <p>Status: <span class="badge badge-${status}">${status}</span></p>
                    </div>
                    <div class="acoes-emprestimo">
                        <button class="secundario" onclick="registrarDevolucaoFuncionario(${aluguel.id})">Registrar Devolução</button>
                    </div>
                </div>
            `;
        });
        
        html += '</div>';
    }
    
    html += '<h4 style="margin-top: 30px;">Empréstimos Devolvidos</h4>';
    
    if (devolvidos.length === 0) {
        html += '<p class="mensagem-info">Nenhum empréstimo devolvido</p>';
    } else {
        html += '<div class="lista-emprestimos">';
        
        devolvidos.forEach(aluguel => {
            const status = aluguel.status || 'concluído';
            const dataAluguel = new Date(aluguel.dataAluguel).toLocaleDateString('pt-BR');
            const dataDevolucao = aluguel.dataDevolucao ? new Date(aluguel.dataDevolucao).toLocaleDateString('pt-BR') : '-';
            
            html += `
                <div class="item-emprestimo devolvido">
                    <div class="info-emprestimo">
                        <h4>${aluguel.livroTitulo}</h4>
                        <p>Autor: ${aluguel.livroAutor}</p>
                        <p>Alugado em: ${dataAluguel}</p>
                        <p>Devolvido em: ${dataDevolucao}</p>
                        <p>Status: <span class="badge badge-${status}">${status}</span></p>
                    </div>
                </div>
            `;
        });
        
        html += '</div>';
    }
    
    html += '</div>';
    container.innerHTML = html;
}

async function registrarDevolucaoFuncionario(aluguelId) {
    if (!confirm('Deseja registrar a devolução deste livro?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/rentals/${aluguelId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            alert('Devolução registrada com sucesso!');
            await carregarEmprestimos();
            await carregarAcervo();
        } else {
            const dados = await response.json();
            alert(dados.erro || 'Erro ao registrar devolução');
        }
    } catch (erro) {
        console.error('Erro ao registrar devolução:', erro);
        alert('Erro ao registrar devolução');
    }
}