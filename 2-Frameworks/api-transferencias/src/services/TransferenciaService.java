package com.techmarket.transferencias.services;

import com.techmarket.transferencias.dto.TransferenciaRequestDTO;
import com.techmarket.transferencias.dto.TransferenciaResponseDTO;
import com.techmarket.transferencias.models.Conta;
import com.techmarket.transferencias.models.Transferencia;
import com.techmarket.transferencias.repositories.ContaRepository;
import com.techmarket.transferencias.repositories.TransferenciaRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

// Service com logica de negocio das transferencias
@Service
public class TransferenciaService {

    @Autowired
    private ContaRepository contaRepository;

    @Autowired
    private TransferenciaRepository transferenciaRepository;

    @Transactional(rollbackFor = Exception.class)
    public TransferenciaResponseDTO realizarTransferencia(TransferenciaRequestDTO request) {

        // Validacao: contas iguais
        if (request.isContasIguais()) {
            throw new IllegalArgumentException(
                "Não é possível transferir para a mesma conta. " +
                "Conta origem e destino devem ser diferentes."
            );
        }

        // Buscar conta origem
        Conta contaOrigem = contaRepository.findById(request.getContaOrigemId())
            .orElseThrow(() -> new IllegalArgumentException(
                "Conta de origem não encontrada. ID: " + request.getContaOrigemId()
            ));

        // Verificar se conta origem esta ativa
        if (!contaOrigem.getAtiva()) {
            throw new IllegalArgumentException(
                "Conta de origem está inativa. Número: " + contaOrigem.getNumeroConta()
            );
        }

        // Buscar conta destino
        Conta contaDestino = contaRepository.findById(request.getContaDestinoId())
            .orElseThrow(() -> new IllegalArgumentException(
                "Conta de destino não encontrada. ID: " + request.getContaDestinoId()
            ));

        // Verificar se conta destino esta ativa
        if (!contaDestino.getAtiva()) {
            throw new IllegalArgumentException(
                "Conta de destino está inativa. Número: " + contaDestino.getNumeroConta()
            );
        }

        // Validar saldo
        if (!contaOrigem.temSaldoSuficiente(request.getValor())) {
            throw new IllegalArgumentException(
                String.format(
                    "Saldo insuficiente. Saldo disponível: R$ %.2f | Valor solicitado: R$ %.2f",
                    contaOrigem.getSaldo(),
                    request.getValor()
                )
            );
        }

        // Criar registro transferencia
        Transferencia transferencia = new Transferencia();
        transferencia.setCodigoOperacao(UUID.randomUUID().toString());
        transferencia.setContaOrigem(contaOrigem);
        transferencia.setContaDestino(contaDestino);
        transferencia.setValor(request.getValor());
        transferencia.setDescricao(request.getDescricao());
        transferencia.setStatus(Transferencia.StatusTransferencia.PROCESSANDO);
        transferencia.setDataTransferencia(LocalDateTime.now());

        // Registrar saldos anteriores
        transferencia.setSaldoOrigemAnterior(contaOrigem.getSaldo());
        transferencia.setSaldoDestinoAnterior(contaDestino.getSaldo());

        try {
            // Realizar debito e credito
            contaOrigem.debitar(request.getValor());
            contaDestino.creditar(request.getValor());

            // Registrar saldos apos operacao
            transferencia.setSaldoOrigemPosterior(contaOrigem.getSaldo());
            transferencia.setSaldoDestinoPosterior(contaDestino.getSaldo());

            // Atualizar status
            transferencia.setStatus(Transferencia.StatusTransferencia.CONCLUIDA);

            // Salvar no banco
            contaRepository.save(contaOrigem);
            contaRepository.save(contaDestino);
            transferenciaRepository.save(transferencia);

            // Retornar resposta
            return TransferenciaResponseDTO.builder()
                .codigoOperacao(transferencia.getCodigoOperacao())
                .status("CONCLUIDA")
                .valor(transferencia.getValor())
                .contaOrigem(contaOrigem.getNumeroConta())
                .contaDestino(contaDestino.getNumeroConta())
                .dataTransferencia(transferencia.getDataTransferencia())
                .saldoOrigemAtual(contaOrigem.getSaldo())
                .saldoDestinoAtual(contaDestino.getSaldo())
                .mensagem("Transferência realizada com sucesso")
                .descricao(transferencia.getDescricao())
                .build();

        } catch (Exception e) {
            transferencia.setStatus(Transferencia.StatusTransferencia.FALHA);
            transferencia.setMensagemErro(e.getMessage());
            transferenciaRepository.save(transferencia);
            throw new RuntimeException("Erro ao processar transferência: " + e.getMessage(), e);
        }
    }

    public TransferenciaResponseDTO consultarPorCodigo(String codigoOperacao) {
        Transferencia transferencia = transferenciaRepository.findByCodigoOperacao(codigoOperacao)
            .orElseThrow(() -> new IllegalArgumentException(
                "Transferência não encontrada. Código: " + codigoOperacao
            ));

        return TransferenciaResponseDTO.builder()
            .codigoOperacao(transferencia.getCodigoOperacao())
            .status(transferencia.getStatus().name())
            .valor(transferencia.getValor())
            .contaOrigem(transferencia.getContaOrigem().getNumeroConta())
            .contaDestino(transferencia.getContaDestino().getNumeroConta())
            .dataTransferencia(transferencia.getDataTransferencia())
            .saldoOrigemAtual(transferencia.getSaldoOrigemPosterior())
            .saldoDestinoAtual(transferencia.getSaldoDestinoPosterior())
            .mensagem(transferencia.getStatus() == Transferencia.StatusTransferencia.CONCLUIDA
                ? "Transferência concluída"
                : transferencia.getMensagemErro())
            .descricao(transferencia.getDescricao())
            .build();
    }
}
