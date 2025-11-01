package com.techmarket.transferencias.models;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

// Entidade Transferencia - historico de operacoes
@Entity
@Table(name = "transferencias", indexes = {
    @Index(name = "idx_codigo_operacao", columnList = "codigo_operacao"),
    @Index(name = "idx_conta_origem", columnList = "conta_origem_id"),
    @Index(name = "idx_conta_destino", columnList = "conta_destino_id"),
    @Index(name = "idx_data_transferencia", columnList = "data_transferencia")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Transferencia {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "codigo_operacao", nullable = false, unique = true, length = 36)
    private String codigoOperacao;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "conta_origem_id", nullable = false)
    private Conta contaOrigem;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "conta_destino_id", nullable = false)
    private Conta contaDestino;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal valor;

    @Column(length = 500)
    private String descricao;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatusTransferencia status;

    @Column(name = "data_transferencia", nullable = false)
    private LocalDateTime dataTransferencia;

    @Column(name = "saldo_origem_anterior", precision = 15, scale = 2)
    private BigDecimal saldoOrigemAnterior;

    @Column(name = "saldo_origem_posterior", precision = 15, scale = 2)
    private BigDecimal saldoOrigemPosterior;

    @Column(name = "saldo_destino_anterior", precision = 15, scale = 2)
    private BigDecimal saldoDestinoAnterior;

    @Column(name = "saldo_destino_posterior", precision = 15, scale = 2)
    private BigDecimal saldoDestinoPosterior;

    @Column(name = "mensagem_erro", length = 1000)
    private String mensagemErro;

    @Column(name = "ip_origem", length = 45)
    private String ipOrigem;

    @PrePersist
    protected void onCreate() {
        if (codigoOperacao == null) {
            codigoOperacao = UUID.randomUUID().toString();
        }
        if (dataTransferencia == null) {
            dataTransferencia = LocalDateTime.now();
        }
    }

    public enum StatusTransferencia {
        PENDENTE,
        PROCESSANDO,
        CONCLUIDA,
        FALHA,
        CANCELADA
    }
}
