// Extrato bancario - TechMarket
// Sistema de visualizacao de transacoes

const CONFIG = {
    VALOR_ALTO_THRESHOLD: 5000,
    ANIMATION_DELAY: 100,
    API_DELAY: 800,
};

// Dados de exemplo
const TRANSACOES_MOCK = [
    {
        id: 1,
        descricao: 'Compra Black Friday - Electronics Premium',
        valor: 8750.00,
        tipo: 'debito',
        data: new Date('2025-11-29T14:30:00'),
        categoria: 'COMPRA'
    },
    {
        id: 2,
        descricao: 'Venda de produtos - Loja Virtual',
        valor: 12500.00,
        tipo: 'credito',
        data: new Date('2025-11-28T10:15:00'),
        categoria: 'VENDA'
    },
    {
        id: 3,
        descricao: 'Transferência recebida - João Silva',
        valor: 3200.00,
        tipo: 'credito',
        data: new Date('2025-11-27T16:45:00'),
        categoria: 'TRANSFERÊNCIA'
    },
    {
        id: 4,
        descricao: 'Pagamento fornecedor - Materiais',
        valor: 6800.00,
        tipo: 'debito',
        data: new Date('2025-11-26T09:20:00'),
        categoria: 'PAGAMENTO'
    },
    {
        id: 5,
        descricao: 'Depósito - Recebimento Cliente',
        valor: 4500.00,
        tipo: 'credito',
        data: new Date('2025-11-25T11:30:00'),
        categoria: 'DEPÓSITO'
    },
    {
        id: 6,
        descricao: 'Compra supermercado - Mart Plus',
        valor: 450.75,
        tipo: 'debito',
        data: new Date('2025-11-24T18:00:00'),
        categoria: 'COMPRA'
    },
    {
        id: 7,
        descricao: 'Pagamento conta de luz - Energia S/A',
        valor: 385.90,
        tipo: 'debito',
        data: new Date('2025-11-23T14:10:00'),
        categoria: 'PAGAMENTO'
    },
    {
        id: 8,
        descricao: 'Investimento Resgatado - Renda Fixa',
        valor: 15000.00,
        tipo: 'credito',
        data: new Date('2025-11-22T10:00:00'),
        categoria: 'INVESTIMENTO'
    },
    {
        id: 9,
        descricao: 'Transferência PIX - Maria Santos',
        valor: 250.00,
        tipo: 'debito',
        data: new Date('2025-11-21T20:30:00'),
        categoria: 'PIX'
    },
    {
        id: 10,
        descricao: 'Reembolso vale-transporte',
        valor: 180.00,
        tipo: 'credito',
        data: new Date('2025-11-20T08:45:00'),
        categoria: 'REEMBOLSO'
    },
    {
        id: 11,
        descricao: 'Compra combustível - Posto Shell',
        valor: 320.00,
        tipo: 'debito',
        data: new Date('2025-11-19T07:15:00'),
        categoria: 'COMPRA'
    },
    {
        id: 12,
        descricao: 'Venda marketplace - MercadoLivre',
        valor: 1890.50,
        tipo: 'credito',
        data: new Date('2025-11-18T15:20:00'),
        categoria: 'VENDA'
    }
];

// Formatar valores
function formatarMoeda(valor, incluirSinal = false) {
    const valorFormatado = valor.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });

    if (!incluirSinal) {
        return valorFormatado;
    }

    return valor >= 0 ? `+ ${valorFormatado}` : `- ${valorFormatado.replace('-', '')}`;
}

// Formatar data
function formatarData(data) {
    const agora = new Date();
    const diferenca = agora - data;
    const umDia = 24 * 60 * 60 * 1000;

    const hora = data.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit'
    });

    if (diferenca < umDia && agora.getDate() === data.getDate()) {
        return `Hoje às ${hora}`;
    }

    if (diferenca < 2 * umDia && agora.getDate() - 1 === data.getDate()) {
        return `Ontem às ${hora}`;
    }

    return data.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    }) + ` às ${hora}`;
}

// Calcular saldo
function calcularSaldo(transacoes) {
    return transacoes.reduce((saldo, t) => {
        return t.tipo === 'credito'
            ? saldo + t.valor
            : saldo - t.valor;
    }, 15000); // Saldo inicial de R$ 15.000,00
}

// Filtrar por periodo
function filtrarPorPeriodo(transacoes, dias) {
    if (dias === 'todos') {
        return transacoes;
    }

    const dataLimite = new Date();
    dataLimite.setDate(dataLimite.getDate() - parseInt(dias));

    return transacoes.filter(t => t.data >= dataLimite);
}

// Renderizar saldo
function renderizarSaldo(saldo) {
    const saldoElement = document.getElementById('saldoAtual');
    const dataElement = document.getElementById('dataAtual');

    // Remove skeleton
    saldoElement.innerHTML = formatarMoeda(saldo);

    // Atualiza data
    const agora = new Date();
    dataElement.textContent = `Atualizado em ${agora.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    })}`;
}

// Criar elemento de transacao
function criarElementoTransacao(transacao) {
    const isValorAlto = Math.abs(transacao.valor) > CONFIG.VALOR_ALTO_THRESHOLD;
    const isCredito = transacao.tipo === 'credito';

    const card = document.createElement('div');
    card.className = `transacao-card${isValorAlto ? ' valor-alto' : ''}`;

    // Ícone
    const icon = document.createElement('div');
    icon.className = `transacao-icon ${transacao.tipo}`;
    icon.textContent = isCredito ? '↓' : '↑';

    // Conteúdo
    const content = document.createElement('div');
    content.className = 'transacao-content';

    const descricao = document.createElement('div');
    descricao.className = 'transacao-descricao';
    descricao.textContent = transacao.descricao;

    const data = document.createElement('div');
    data.className = 'transacao-data';
    data.textContent = formatarData(transacao.data);

    content.appendChild(descricao);
    content.appendChild(data);

    // Valores
    const valores = document.createElement('div');
    valores.className = 'transacao-valores';

    const valor = document.createElement('div');
    valor.className = `transacao-valor ${transacao.tipo}`;
    valor.textContent = formatarMoeda(transacao.valor, true);

    const categoria = document.createElement('div');
    categoria.className = 'transacao-categoria';
    categoria.textContent = transacao.categoria;

    valores.appendChild(valor);
    valores.appendChild(categoria);

    // Monta card
    card.appendChild(icon);
    card.appendChild(content);
    card.appendChild(valores);

    return card;
}

// Renderizar transacoes
async function renderizarTransacoes(transacoes) {
    const lista = document.getElementById('listaTransacoes');
    const loading = document.getElementById('loading');
    const emptyState = document.getElementById('emptyState');

    // Limpa lista
    lista.innerHTML = '';

    // Mostra loading
    loading.style.display = 'block';
    emptyState.style.display = 'none';

    // Simula carregamento da API
    await new Promise(resolve => setTimeout(resolve, CONFIG.API_DELAY));

    // Esconde loading
    loading.style.display = 'none';

    // Verifica se há transações
    if (transacoes.length === 0) {
        emptyState.style.display = 'block';
        return;
    }

    // Renderiza transações com animação sequencial
    transacoes.forEach((transacao, index) => {
        setTimeout(() => {
            const elemento = criarElementoTransacao(transacao);
            lista.appendChild(elemento);
        }, index * CONFIG.ANIMATION_DELAY);
    });
}

// Configurar filtros
function configurarFiltros() {
    const botoes = document.querySelectorAll('.filtro-btn');

    botoes.forEach(botao => {
        botao.addEventListener('click', async () => {
            // Remove 'active' de todos
            botoes.forEach(b => b.classList.remove('active'));

            // Adiciona 'active' no clicado
            botao.classList.add('active');

            // Filtra e renderiza
            const periodo = botao.dataset.periodo;
            const transacoesFiltradas = filtrarPorPeriodo(TRANSACOES_MOCK, periodo);

            await renderizarTransacoes(transacoesFiltradas);

            // Atualiza saldo
            const saldo = calcularSaldo(transacoesFiltradas);
            renderizarSaldo(saldo);
        });
    });
}

// Inicializar
async function inicializar() {

    // Carrega transações iniciais
    const saldo = calcularSaldo(TRANSACOES_MOCK);
    renderizarSaldo(saldo);

    await renderizarTransacoes(TRANSACOES_MOCK);

    configurarFiltros();
}

// Performance - lazy loading
if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, {
        threshold: 0.1
    });

    // Observar novos elementos
    const observarElementos = () => {
        const cards = document.querySelectorAll('.transacao-card:not(.visible)');
        cards.forEach(card => observer.observe(card));
    };

    // Chamar a cada 500ms
    setInterval(observarElementos, 500);
}

// Aguardar DOM
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializar);
} else {
    inicializar();
}

