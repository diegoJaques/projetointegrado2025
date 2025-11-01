// Validacao de formulario
// Sistema para validar CPF, data de nascimento e telefone

// Funcao para validar CPF
function validarCPF(cpf) {
    // Remove caracteres não numéricos
    cpf = cpf.replace(/\D/g, '');

    // Verifica se tem 11 dígitos
    if (cpf.length !== 11) {
        return false;
    }

    // Verifica se não é uma sequência (111.111.111-11, 222.222.222-22, etc)
    if (/^(\d)\1{10}$/.test(cpf)) {
        return false;
    }

    // Validação do dígito verificador
    // Primeiro dígito
    let soma = 0;
    for (let i = 0; i < 9; i++) {
        soma += parseInt(cpf.charAt(i)) * (10 - i);
    }
    let resto = (soma * 10) % 11;
    if (resto === 10 || resto === 11) resto = 0;
    if (resto !== parseInt(cpf.charAt(9))) return false;

    // Segundo dígito
    soma = 0;
    for (let i = 0; i < 10; i++) {
        soma += parseInt(cpf.charAt(i)) * (11 - i);
    }
    resto = (soma * 10) % 11;
    if (resto === 10 || resto === 11) resto = 0;
    if (resto !== parseInt(cpf.charAt(10))) return false;

    return true;
}

// Validar data de nascimento
function validarDataNascimento(data) {
    // Verifica formato DD/MM/AAAA
    const regex = /^(\d{2})\/(\d{2})\/(\d{4})$/;
    const match = data.match(regex);

    if (!match) {
        return {
            valido: false,
            mensagem: 'Formato inválido. Use DD/MM/AAAA'
        };
    }

    const dia = parseInt(match[1]);
    const mes = parseInt(match[2]);
    const ano = parseInt(match[3]);

    // Verifica se é uma data válida
    const dataObj = new Date(ano, mes - 1, dia);

    if (
        dataObj.getFullYear() !== ano ||
        dataObj.getMonth() !== mes - 1 ||
        dataObj.getDate() !== dia
    ) {
        return {
            valido: false,
            mensagem: 'Data inválida'
        };
    }

    // Verifica se não é data futura
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    if (dataObj > hoje) {
        return {
            valido: false,
            mensagem: 'Data de nascimento não pode ser futura'
        };
    }

    // Calcula idade
    let idade = hoje.getFullYear() - dataObj.getFullYear();
    const mesAtual = hoje.getMonth();
    const diaAtual = hoje.getDate();

    // Ajusta idade se ainda não fez aniversário este ano
    if (mesAtual < dataObj.getMonth() ||
        (mesAtual === dataObj.getMonth() && diaAtual < dataObj.getDate())) {
        idade--;
    }

    // Verifica idade mínima (18 anos)
    if (idade < 18) {
        return {
            valido: false,
            mensagem: `Idade mínima: 18 anos (você tem ${idade} anos)`
        };
    }

    // Verifica idade máxima (120 anos)
    if (idade > 120) {
        return {
            valido: false,
            mensagem: 'Data de nascimento inválida'
        };
    }

    return {
        valido: true,
        mensagem: ''
    };
}

// Validar telefone
function validarTelefone(telefone) {
    // Remove caracteres não numéricos
    const numeros = telefone.replace(/\D/g, '');

    // Deve ter 10 dígitos (fixo) ou 11 dígitos (celular)
    if (numeros.length !== 10 && numeros.length !== 11) {
        return false;
    }

    // Extrai DDD (primeiros 2 dígitos)
    const ddd = parseInt(numeros.substring(0, 2));

    // DDD deve estar entre 11 e 99
    if (ddd < 11 || ddd > 99) {
        return false;
    }

    // Se tem 11 dígitos (celular), deve começar com 9
    if (numeros.length === 11) {
        const primeiroDigito = numeros.charAt(2);
        if (primeiroDigito !== '9') {
            return false;
        }
    }

    // Verifica se não é uma sequência
    if (/^(\d)\1+$/.test(numeros)) {
        return false;
    }

    return true;
}

// Validar email
function validarEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

// Validar CEP
function validarCEP(cep) {
    const numeros = cep.replace(/\D/g, '');
    return numeros.length === 8;
}

// Mascaras de input

// Mascara CPF
function mascaraCPF(valor) {
    return valor
        .replace(/\D/g, '') // Remove não-dígitos
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

// Mascara data
function mascaraData(valor) {
    return valor
        .replace(/\D/g, '')
        .replace(/(\d{2})(\d)/, '$1/$2')
        .replace(/(\d{2})(\d)/, '$1/$2')
        .replace(/(\d{4})\d+?$/, '$1');
}

// Mascara telefone
function mascaraTelefone(valor) {
    valor = valor.replace(/\D/g, '');

    if (valor.length <= 10) {
        // Formato fixo: (00) 0000-0000
        return valor
            .replace(/(\d{2})(\d)/, '($1) $2')
            .replace(/(\d{4})(\d)/, '$1-$2');
    } else {
        // Formato celular: (00) 00000-0000
        return valor
            .replace(/(\d{2})(\d)/, '($1) $2')
            .replace(/(\d{5})(\d)/, '$1-$2');
    }
}

// Mascara CEP
function mascaraCEP(valor) {
    return valor
        .replace(/\D/g, '')
        .replace(/(\d{5})(\d)/, '$1-$2');
}

// Funcao para validar um campo
function validarCampo(input) {
    const valor = input.value.trim();
    const grupo = input.closest('.form-group');
    const errorDiv = grupo.querySelector('.error-message');

    // Limpa estado anterior
    input.classList.remove('valid', 'invalid');
    errorDiv.classList.remove('show');
    errorDiv.textContent = '';

    // Campo obrigatório vazio
    if (input.hasAttribute('required') && !valor) {
        mostrarErro(input, 'Este campo é obrigatório');
        return false;
    }

    // Validações específicas por campo
    switch (input.id) {
        case 'nome':
            if (valor.length < 3) {
                mostrarErro(input, 'Nome deve ter pelo menos 3 caracteres');
                return false;
            }
            if (!/^[a-záàâãéèêíïóôõöúçñ\s]+$/i.test(valor)) {
                mostrarErro(input, 'Nome deve conter apenas letras');
                return false;
            }
            break;

        case 'cpf':
            if (!validarCPF(valor)) {
                mostrarErro(input, 'CPF inválido. Verifique os 11 dígitos');
                return false;
            }
            break;

        case 'dataNascimento':
            const resultado = validarDataNascimento(valor);
            if (!resultado.valido) {
                mostrarErro(input, resultado.mensagem);
                return false;
            }
            break;

        case 'telefone':
            if (!validarTelefone(valor)) {
                mostrarErro(input, 'Telefone inválido. Use (DDD) 9XXXX-XXXX');
                return false;
            }
            break;

        case 'email':
            if (!validarEmail(valor)) {
                mostrarErro(input, 'E-mail inválido');
                return false;
            }
            break;

        case 'cep':
            if (!validarCEP(valor)) {
                mostrarErro(input, 'CEP inválido. Use 00000-000');
                return false;
            }
            break;

        case 'termos':
            if (!input.checked) {
                mostrarErro(input, 'Você deve aceitar os termos de uso');
                return false;
            }
            break;
    }

    // Campo válido
    if (valor || input.type === 'checkbox') {
        input.classList.add('valid');
    }

    return true;
}

// Mostrar erro
function mostrarErro(input, mensagem) {
    input.classList.add('invalid');

    const grupo = input.closest('.form-group');
    const errorDiv = grupo.querySelector('.error-message');

    errorDiv.textContent = mensagem;
    errorDiv.classList.add('show');
}

// Quando a pagina carregar
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('formCadastro');

    // Aplicar mascaras
    document.getElementById('cpf').addEventListener('input', (e) => {
        e.target.value = mascaraCPF(e.target.value);
    });

    document.getElementById('dataNascimento').addEventListener('input', (e) => {
        e.target.value = mascaraData(e.target.value);
    });

    document.getElementById('telefone').addEventListener('input', (e) => {
        e.target.value = mascaraTelefone(e.target.value);
    });

    document.getElementById('cep').addEventListener('input', (e) => {
        e.target.value = mascaraCEP(e.target.value);
    });

    // Validar ao sair do campo
    const camposValidacao = form.querySelectorAll('input[required], select[required]');

    camposValidacao.forEach(campo => {
        campo.addEventListener('blur', () => {
            validarCampo(campo);
        });

        // Remover erro ao digitar
        campo.addEventListener('input', () => {
            if (campo.classList.contains('invalid')) {
                campo.classList.remove('invalid');
                const grupo = campo.closest('.form-group');
                const errorDiv = grupo.querySelector('.error-message');
                errorDiv.classList.remove('show');
            }
        });
    });

    // Ao enviar formulario
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Validar todos campos
        let formValido = true;
        camposValidacao.forEach(campo => {
            if (!validarCampo(campo)) {
                formValido = false;
            }
        });

        if (!formValido) {
            // Ir para primeiro erro
            const primeiroErro = form.querySelector('.invalid');
            if (primeiroErro) {
                primeiroErro.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center'
                });
                primeiroErro.focus();
            }
            return;
        }

        // Simular envio
        const btnSubmit = document.getElementById('btnSubmit');
        const btnTexto = btnSubmit.querySelector('span');
        const btnLoader = btnSubmit.querySelector('.btn-loader');

        btnSubmit.disabled = true;
        btnTexto.style.display = 'none';
        btnLoader.style.display = 'block';

        await new Promise(resolve => setTimeout(resolve, 2000));
        btnSubmit.disabled = false;
        btnTexto.style.display = 'inline';
        btnLoader.style.display = 'none';

        // Mostrar sucesso
        const mensagemSucesso = document.getElementById('mensagemSucesso');
        mensagemSucesso.style.display = 'block';

        // Voltar pro topo
        window.scrollTo({ top: 0, behavior: 'smooth' });

        // Limpar depois de 3 segundos
        setTimeout(() => {
            form.reset();
            mensagemSucesso.style.display = 'none';

            // Limpar classes
            camposValidacao.forEach(campo => {
                campo.classList.remove('valid', 'invalid');
            });
        }, 3000);

        console.log('✅ Formulário validado e enviado com sucesso!');
        console.log('Dados:', {
            nome: form.nome.value,
            cpf: form.cpf.value,
            dataNascimento: form.dataNascimento.value,
            telefone: form.telefone.value,
            email: form.email.value,
            cep: form.cep.value
        });
    });
});

// Limpar formulario
function limparFormulario() {
    const form = document.getElementById('formCadastro');
    form.reset();

    // Remover classes
    const campos = form.querySelectorAll('.form-control');
    campos.forEach(campo => {
        campo.classList.remove('valid', 'invalid');
    });

    // Remover erros
    const erros = form.querySelectorAll('.error-message');
    erros.forEach(erro => {
        erro.classList.remove('show');
    });

    // Esconder sucesso
    document.getElementById('mensagemSucesso').style.display = 'none';

    console.log('Formulario limpo');
}
