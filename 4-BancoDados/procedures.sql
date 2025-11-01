-- Procedures SQL TechMarket
-- Sistema de consulta de extrato e transferencias

-- Tabela de Contas
CREATE TABLE IF NOT EXISTS contas (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    numero_conta VARCHAR(20) NOT NULL UNIQUE,
    titular VARCHAR(100) NOT NULL,
    cpf VARCHAR(14) NOT NULL,
    saldo DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    tipo ENUM('CORRENTE', 'POUPANCA', 'INVESTIMENTO') NOT NULL,
    ativa BOOLEAN NOT NULL DEFAULT TRUE,
    data_criacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_numero_conta (numero_conta),
    INDEX idx_cpf (cpf),
    INDEX idx_ativa (ativa)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabela de Transferencias
CREATE TABLE IF NOT EXISTS transferencias (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    codigo_operacao VARCHAR(36) NOT NULL UNIQUE,
    conta_origem_id BIGINT NOT NULL,
    conta_destino_id BIGINT NOT NULL,
    valor DECIMAL(15,2) NOT NULL,
    descricao VARCHAR(500),
    status ENUM('PENDENTE', 'PROCESSANDO', 'CONCLUIDA', 'FALHA', 'CANCELADA') NOT NULL,
    data_transferencia DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Auditoria de saldos
    saldo_origem_anterior DECIMAL(15,2),
    saldo_origem_posterior DECIMAL(15,2),
    saldo_destino_anterior DECIMAL(15,2),
    saldo_destino_posterior DECIMAL(15,2),

    mensagem_erro VARCHAR(1000),
    ip_origem VARCHAR(45),

    FOREIGN KEY (conta_origem_id) REFERENCES contas(id),
    FOREIGN KEY (conta_destino_id) REFERENCES contas(id),

    INDEX idx_codigo_operacao (codigo_operacao),
    INDEX idx_conta_origem (conta_origem_id),
    INDEX idx_conta_destino (conta_destino_id),
    INDEX idx_data_transferencia (data_transferencia),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DELIMITER $$

-- Consulta extrato de uma conta com filtro de periodo
-- Uso: CALL sp_consultar_extrato(conta_id, data_inicio, data_fim, limite)
CREATE PROCEDURE sp_consultar_extrato(
    IN p_conta_id BIGINT,
    IN p_data_inicio DATE,
    IN p_data_fim DATE,
    IN p_limite INT
)
BEGIN
    DECLARE v_conta_existe INT DEFAULT 0;
    DECLARE v_numero_conta VARCHAR(20);
    DECLARE v_titular VARCHAR(100);
    DECLARE v_saldo_atual DECIMAL(15,2);
    DECLARE v_total_creditos DECIMAL(15,2) DEFAULT 0;
    DECLARE v_total_debitos DECIMAL(15,2) DEFAULT 0;
    DECLARE v_data_fim_ajustada DATE;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SELECT 'ERRO' AS status, 'Erro ao processar consulta' AS mensagem;
    END;

    START TRANSACTION;

    -- Verifica se a conta existe
    SELECT COUNT(*) INTO v_conta_existe
    FROM contas
    WHERE id = p_conta_id AND ativa = TRUE;

    IF v_conta_existe = 0 THEN
        ROLLBACK;
        SELECT 'ERRO' AS status,
               CONCAT('Conta ID ', p_conta_id, ' não encontrada ou inativa') AS mensagem;
        LEAVE sp_consultar_extrato;
    END IF;

    -- Ajusta limite
    IF p_limite IS NULL OR p_limite <= 0 THEN
        SET p_limite = 10;
    ELSEIF p_limite > 100 THEN
        SET p_limite = 100;
    END IF;

    -- Ajusta data fim
    IF p_data_fim IS NULL THEN
        SET v_data_fim_ajustada = CURDATE();
    ELSE
        SET v_data_fim_ajustada = p_data_fim;
    END IF;

    -- Valida periodo
    IF p_data_inicio IS NOT NULL AND p_data_inicio > v_data_fim_ajustada THEN
        ROLLBACK;
        SELECT 'ERRO' AS status,
               'Data inicial não pode ser maior que data final' AS mensagem;
        LEAVE sp_consultar_extrato;
    END IF;

    -- Busca dados da conta
    SELECT
        numero_conta,
        titular,
        saldo
    INTO
        v_numero_conta,
        v_titular,
        v_saldo_atual
    FROM contas
    WHERE id = p_conta_id;

    -- Calcula saldo no periodo
    IF p_data_inicio IS NOT NULL THEN
        SELECT COALESCE(SUM(valor), 0) INTO v_total_creditos
        FROM transferencias
        WHERE conta_destino_id = p_conta_id
          AND status = 'CONCLUIDA'
          AND DATE(data_transferencia) BETWEEN p_data_inicio AND v_data_fim_ajustada;

        SELECT COALESCE(SUM(valor), 0) INTO v_total_debitos
        FROM transferencias
        WHERE conta_origem_id = p_conta_id
          AND status = 'CONCLUIDA'
          AND DATE(data_transferencia) BETWEEN p_data_inicio AND v_data_fim_ajustada;
    END IF;

    -- Resultado 1: Dados da conta
    SELECT
        'SUCESSO' AS status,
        p_conta_id AS conta_id,
        v_numero_conta AS numero_conta,
        v_titular AS titular,
        v_saldo_atual AS saldo_atual,
        v_total_creditos AS total_creditos_periodo,
        v_total_debitos AS total_debitos_periodo,
        (v_total_creditos - v_total_debitos) AS saldo_periodo,
        COALESCE(p_data_inicio, 'SEM FILTRO') AS data_inicio,
        v_data_fim_ajustada AS data_fim,
        NOW() AS data_consulta;

    -- Resultado 2: Lista de transacoes
    SELECT
        t.id AS transacao_id,
        t.codigo_operacao,
        t.data_transferencia,
        t.valor,
        t.descricao,
        t.status,

        CASE
            WHEN t.conta_destino_id = p_conta_id THEN 'CREDITO'
            WHEN t.conta_origem_id = p_conta_id THEN 'DEBITO'
        END AS tipo_transacao,

        CASE
            WHEN t.conta_destino_id = p_conta_id THEN co.numero_conta
            WHEN t.conta_origem_id = p_conta_id THEN cd.numero_conta
        END AS conta_outra_ponta,

        CASE
            WHEN t.conta_destino_id = p_conta_id THEN co.titular
            WHEN t.conta_origem_id = p_conta_id THEN cd.titular
        END AS titular_outra_ponta,

        CASE
            WHEN t.conta_destino_id = p_conta_id THEN t.saldo_destino_anterior
            WHEN t.conta_origem_id = p_conta_id THEN t.saldo_origem_anterior
        END AS saldo_antes,

        CASE
            WHEN t.conta_destino_id = p_conta_id THEN t.saldo_destino_posterior
            WHEN t.conta_origem_id = p_conta_id THEN t.saldo_origem_posterior
        END AS saldo_depois,

        IF(t.valor > 5000, 'SIM', 'NÃO') AS valor_alto

    FROM transferencias t
    LEFT JOIN contas co ON t.conta_origem_id = co.id
    LEFT JOIN contas cd ON t.conta_destino_id = cd.id

    WHERE (t.conta_origem_id = p_conta_id OR t.conta_destino_id = p_conta_id)
      AND t.status = 'CONCLUIDA'
      AND (
          p_data_inicio IS NULL
          OR DATE(t.data_transferencia) BETWEEN p_data_inicio AND v_data_fim_ajustada
      )
    ORDER BY t.data_transferencia DESC
    LIMIT p_limite;

    COMMIT;

END$$

DELIMITER ;

DELIMITER $$

-- Calcula saldo de uma conta
CREATE PROCEDURE sp_calcular_saldo_conta(
    IN p_conta_id BIGINT,
    OUT p_saldo DECIMAL(15,2)
)
BEGIN
    DECLARE v_creditos DECIMAL(15,2) DEFAULT 0;
    DECLARE v_debitos DECIMAL(15,2) DEFAULT 0;

    SELECT COALESCE(SUM(valor), 0) INTO v_creditos
    FROM transferencias
    WHERE conta_destino_id = p_conta_id AND status = 'CONCLUIDA';

    SELECT COALESCE(SUM(valor), 0) INTO v_debitos
    FROM transferencias
    WHERE conta_origem_id = p_conta_id AND status = 'CONCLUIDA';

    SET p_saldo = v_creditos - v_debitos;
END$$

-- Retorna ultimas N transacoes
CREATE PROCEDURE sp_obter_ultimas_transacoes(
    IN p_conta_id BIGINT,
    IN p_quantidade INT
)
BEGIN
    CALL sp_consultar_extrato(p_conta_id, NULL, NULL, p_quantidade);
END$$

-- Extrato de X dias atras
CREATE PROCEDURE sp_extrato_periodo(
    IN p_conta_id BIGINT,
    IN p_dias INT
)
BEGIN
    DECLARE v_data_inicio DATE;
    SET v_data_inicio = DATE_SUB(CURDATE(), INTERVAL p_dias DAY);
    CALL sp_consultar_extrato(p_conta_id, v_data_inicio, CURDATE(), 10);
END$$

DELIMITER ;

-- Dados de teste
INSERT INTO contas (numero_conta, titular, cpf, saldo, tipo) VALUES
('12345-6', 'João Silva', '123.456.789-00', 10000.00, 'CORRENTE'),
('98765-4', 'Maria Santos', '987.654.321-00', 5000.00, 'CORRENTE'),
('55555-5', 'Pedro Oliveira', '555.555.555-55', 15000.00, 'POUPANCA');

INSERT INTO transferencias (
    codigo_operacao, conta_origem_id, conta_destino_id, valor, descricao,
    status, data_transferencia, saldo_origem_anterior, saldo_origem_posterior,
    saldo_destino_anterior, saldo_destino_posterior
) VALUES
(UUID(), 1, 2, 1500.00, 'Pagamento de serviços', 'CONCLUIDA', DATE_SUB(NOW(), INTERVAL 1 DAY), 10000.00, 8500.00, 5000.00, 6500.00),
(UUID(), 2, 1, 800.00, 'Reembolso', 'CONCLUIDA', DATE_SUB(NOW(), INTERVAL 2 DAY), 6500.00, 5700.00, 8500.00, 9300.00),
(UUID(), 1, 3, 6000.00, 'Transferência Black Friday', 'CONCLUIDA', DATE_SUB(NOW(), INTERVAL 3 DAY), 9300.00, 3300.00, 15000.00, 21000.00),
(UUID(), 3, 1, 2500.00, 'Venda de produto', 'CONCLUIDA', DATE_SUB(NOW(), INTERVAL 5 DAY), 21000.00, 18500.00, 3300.00, 5800.00),
(UUID(), 1, 2, 500.00, 'Pagamento conta de luz', 'CONCLUIDA', DATE_SUB(NOW(), INTERVAL 7 DAY), 5800.00, 5300.00, 5700.00, 6200.00),
(UUID(), 2, 1, 3000.00, 'Recebimento aluguel', 'CONCLUIDA', DATE_SUB(NOW(), INTERVAL 10 DAY), 6200.00, 3200.00, 5300.00, 8300.00),
(UUID(), 1, 3, 200.00, 'PIX', 'CONCLUIDA', DATE_SUB(NOW(), INTERVAL 15 DAY), 8300.00, 8100.00, 18500.00, 18700.00),
(UUID(), 3, 2, 7500.00, 'Investimento', 'CONCLUIDA', DATE_SUB(NOW(), INTERVAL 20 DAY), 18700.00, 11200.00, 3200.00, 10700.00),
(UUID(), 2, 1, 1200.00, 'Freelance', 'CONCLUIDA', DATE_SUB(NOW(), INTERVAL 25 DAY), 10700.00, 9500.00, 8100.00, 9300.00),
(UUID(), 1, 2, 300.00, 'Presente', 'CONCLUIDA', DATE_SUB(NOW(), INTERVAL 30 DAY), 9300.00, 9000.00, 9500.00, 9800.00);

-- Indices para performance
CREATE INDEX idx_transferencias_conta_data ON transferencias(conta_origem_id, data_transferencia);
CREATE INDEX idx_transferencias_destino_data ON transferencias(conta_destino_id, data_transferencia);
CREATE INDEX idx_transferencias_status_data ON transferencias(status, data_transferencia);
