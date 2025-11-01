package com.techmarket.transferencias.dto;

import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

// DTO de request para transferencias
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TransferenciaRequestDTO {

    @NotNull(message = "ID da conta de origem é obrigatório")
    @Positive(message = "ID da conta de origem deve ser um número positivo")
    private Long contaOrigemId;

    @NotNull(message = "ID da conta de destino é obrigatório")
    @Positive(message = "ID da conta de destino deve ser um número positivo")
    private Long contaDestinoId;

    @NotNull(message = "Valor da transferência é obrigatório")
    @DecimalMin(value = "0.01", message = "Valor mínimo para transferência é R$ 0,01")
    @DecimalMax(value = "999999999.99", message = "Valor máximo para transferência é R$ 999.999.999,99")
    @Digits(integer = 12, fraction = 2, message = "Valor deve ter no máximo 12 dígitos inteiros e 2 decimais")
    private BigDecimal valor;

    @Size(max = 500, message = "Descrição deve ter no máximo 500 caracteres")
    private String descricao;

    // Verifica se origem e destino sao iguais
    public boolean isContasIguais() {
        return contaOrigemId != null && contaOrigemId.equals(contaDestinoId);
    }
}
