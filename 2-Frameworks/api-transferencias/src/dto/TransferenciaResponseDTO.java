package com.techmarket.transferencias.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

// DTO de resposta para transferencias
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TransferenciaResponseDTO {

    private String codigoOperacao;
    private String status;
    private BigDecimal valor;
    private String contaOrigem;
    private String contaDestino;
    private LocalDateTime dataTransferencia;
    private BigDecimal saldoOrigemAtual;
    private BigDecimal saldoDestinoAtual;
    private String mensagem;
    private String descricao;
}
