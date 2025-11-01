# API de Transferências Financeiras - TechMarket

## Descrição

API REST desenvolvida em **Spring Boot** para realizar transferências financeiras seguras entre contas, atendendo aos requisitos do Passo 2 do Projeto Integrado.

## Funcionalidades

✅ **Validação de Saldo**: Verifica saldo disponível antes de processar transferência
✅ **Registro Completo**: Armazena histórico detalhado de todas as transações
✅ **Código Único (UUID)**: Cada operação recebe um identificador único para rastreamento
✅ **Transações Atômicas**: Usa @Transactional para garantir consistência (ACID)
✅ **Auditoria**: Registra saldos antes e depois de cada operação
✅ **Tratamento de Erros**: Mensagens claras para cada tipo de erro
✅ **Validações Bean Validation**: Validações automáticas nos DTOs

---

## Tecnologias Utilizadas

- **Java 17**
- **Spring Boot 3.2.0**
- **Spring Data JPA** (ORM)
- **MySQL** (Produção)
- **H2 Database** (Testes)
- **Lombok** (Redução de boilerplate)
- **Jakarta Validation** (Bean Validation)
- **Maven** (Gerenciamento de dependências)

---

## Estrutura do Projeto

```
api-transferencias/
├── src/
│   ├── controllers/
│   │   └── TransferenciaController.java    # Endpoints REST
│   ├── services/
│   │   └── TransferenciaService.java       # Lógica de negócio
│   ├── repositories/
│   │   ├── ContaRepository.java            # Acesso a dados - Conta
│   │   └── TransferenciaRepository.java    # Acesso a dados - Transferência
│   ├── models/
│   │   ├── Conta.java                      # Entidade Conta
│   │   └── Transferencia.java              # Entidade Transferência
│   └── dto/
│       ├── TransferenciaRequestDTO.java    # DTO de requisição
│       └── TransferenciaResponseDTO.java   # DTO de resposta
├── pom.xml                                  # Dependências Maven
└── README.md                                # Este arquivo
```

---

## Endpoints

### 1. Realizar Transferência

**POST** `/api/transferencias`

**Request Body:**
```json
{
  "contaOrigemId": 1,
  "contaDestinoId": 2,
  "valor": 1500.00,
  "descricao": "Pagamento fornecedor"
}
```

**Response (201 CREATED):**
```json
{
  "codigoOperacao": "a3f7d8b2-4c1e-4a9b-8d3f-2e7c9b4a1f6d",
  "status": "CONCLUIDA",
  "valor": 1500.00,
  "contaOrigem": "12345-6",
  "contaDestino": "98765-4",
  "dataTransferencia": "2025-01-15T14:30:00",
  "saldoOrigemAtual": 8500.00,
  "saldoDestinoAtual": 3500.00,
  "mensagem": "Transferência realizada com sucesso",
  "descricao": "Pagamento fornecedor"
}
```

**Response Erro - Saldo Insuficiente (400 BAD REQUEST):**
```json
{
  "status": "FALHA",
  "mensagem": "Saldo insuficiente. Saldo disponível: R$ 500,00 | Valor solicitado: R$ 1.500,00"
}
```

---

### 2. Consultar Transferência

**GET** `/api/transferencias/{codigoOperacao}`

**Response (200 OK):**
```json
{
  "codigoOperacao": "a3f7d8b2-4c1e-4a9b-8d3f-2e7c9b4a1f6d",
  "status": "CONCLUIDA",
  "valor": 1500.00,
  "contaOrigem": "12345-6",
  "contaDestino": "98765-4",
  "dataTransferencia": "2025-01-15T14:30:00",
  "saldoOrigemAtual": 8500.00,
  "saldoDestinoAtual": 3500.00,
  "mensagem": "Transferência concluída",
  "descricao": "Pagamento fornecedor"
}
```

---

### 3. Health Check

**GET** `/api/transferencias/health`

**Response (200 OK):**
```
API Transferências - Online
```

---

## Validações Implementadas

### Validações de Request (Bean Validation)

| Campo | Validação |
|-------|-----------|
| contaOrigemId | Obrigatório, número positivo |
| contaDestinoId | Obrigatório, número positivo |
| valor | Obrigatório, mínimo R$ 0,01, máximo R$ 999.999.999,99 |
| descricao | Opcional, máximo 500 caracteres |

### Validações de Negócio (Service)

- ✅ Conta de origem existe
- ✅ Conta de destino existe
- ✅ Conta de origem está ativa
- ✅ Conta de destino está ativa
- ✅ Saldo suficiente na origem
- ✅ Origem e destino são diferentes
- ✅ Valor maior que zero

---

## Banco de Dados

### Tabela: contas

```sql
CREATE TABLE contas (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    numero_conta VARCHAR(20) NOT NULL UNIQUE,
    titular VARCHAR(100) NOT NULL,
    cpf VARCHAR(14) NOT NULL,
    saldo DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    tipo ENUM('CORRENTE', 'POUPANCA', 'INVESTIMENTO') NOT NULL,
    ativa BOOLEAN NOT NULL DEFAULT TRUE,
    data_criacao DATETIME NOT NULL,
    data_atualizacao DATETIME
);
```

### Tabela: transferencias

```sql
CREATE TABLE transferencias (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    codigo_operacao VARCHAR(36) NOT NULL UNIQUE,
    conta_origem_id BIGINT NOT NULL,
    conta_destino_id BIGINT NOT NULL,
    valor DECIMAL(15,2) NOT NULL,
    descricao VARCHAR(500),
    status ENUM('PENDENTE', 'PROCESSANDO', 'CONCLUIDA', 'FALHA', 'CANCELADA') NOT NULL,
    data_transferencia DATETIME NOT NULL,
    saldo_origem_anterior DECIMAL(15,2),
    saldo_origem_posterior DECIMAL(15,2),
    saldo_destino_anterior DECIMAL(15,2),
    saldo_destino_posterior DECIMAL(15,2),
    mensagem_erro VARCHAR(1000),
    ip_origem VARCHAR(45),
    FOREIGN KEY (conta_origem_id) REFERENCES contas(id),
    FOREIGN KEY (conta_destino_id) REFERENCES contas(id),
    INDEX idx_codigo_operacao (codigo_operacao),
    INDEX idx_data_transferencia (data_transferencia)
);
```

---

## Como Executar

### Pré-requisitos
- Java 17+
- Maven 3.8+
- MySQL 8.0+ (ou H2 para testes)

### Passos

1. **Clone o projeto**
```bash
cd C:\Users\Diego\projetoIntegrado\2-Frameworks\api-transferencias
```

2. **Configure o banco de dados**

Edite `src/main/resources/application.properties`:
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/techmarket
spring.datasource.username=root
spring.datasource.password=sua_senha

spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
```

3. **Compile o projeto**
```bash
mvn clean install
```

4. **Execute a aplicação**
```bash
mvn spring-boot:run
```

5. **Acesse a API**
```
http://localhost:8080/api/transferencias
```

---

## Testes com Postman

### Criar Contas de Teste (SQL)
```sql
INSERT INTO contas (numero_conta, titular, cpf, saldo, tipo, ativa, data_criacao)
VALUES
  ('12345-6', 'João Silva', '123.456.789-00', 10000.00, 'CORRENTE', TRUE, NOW()),
  ('98765-4', 'Maria Santos', '987.654.321-00', 2000.00, 'CORRENTE', TRUE, NOW());
```

### Realizar Transferência
```bash
curl -X POST http://localhost:8080/api/transferencias \
  -H "Content-Type: application/json" \
  -d '{
    "contaOrigemId": 1,
    "contaDestinoId": 2,
    "valor": 1500.00,
    "descricao": "Teste de transferência"
  }'
```

---

## Possíveis Melhorias Futuras

- 🔐 Implementar autenticação JWT
- 📊 Adicionar paginação no histórico de transferências
- 🔔 Notificações por email/SMS após transferência
- 💳 Suporte a diferentes moedas
- 🧪 Testes unitários e de integração
- 📈 Métricas com Actuator + Prometheus
- 🐳 Containerização com Docker
- ☁️ Deploy em AWS/Azure

---

## Autor

**Projeto Integrado - TechMarket**
Análise e Desenvolvimento de Sistemas
Anhanguera - 2025

---

## Licença

Este projeto é parte de um trabalho acadêmico.
