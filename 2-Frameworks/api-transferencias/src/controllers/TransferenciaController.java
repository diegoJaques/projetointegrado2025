package com.techmarket.transferencias.controllers;

import com.techmarket.transferencias.dto.TransferenciaRequestDTO;
import com.techmarket.transferencias.dto.TransferenciaResponseDTO;
import com.techmarket.transferencias.services.TransferenciaService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

// Controller para transferencias financeiras
@RestController
@RequestMapping("/api/transferencias")
@CrossOrigin(origins = "*")
public class TransferenciaController {

    @Autowired
    private TransferenciaService transferenciaService;

    // Endpoint para realizar transferencia
    @PostMapping
    public ResponseEntity<TransferenciaResponseDTO> realizarTransferencia(
            @Valid @RequestBody TransferenciaRequestDTO request) {

        try {
            TransferenciaResponseDTO response = transferenciaService.realizarTransferencia(request);

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(response);

        } catch (IllegalArgumentException e) {
            return ResponseEntity
                    .badRequest()
                    .body(TransferenciaResponseDTO.builder()
                            .status("FALHA")
                            .mensagem(e.getMessage())
                            .build());

        } catch (Exception e) {
            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(TransferenciaResponseDTO.builder()
                            .status("ERRO")
                            .mensagem("Erro ao processar transferência: " + e.getMessage())
                            .build());
        }
    }

    // Consultar transferencia por codigo
    @GetMapping("/{codigoOperacao}")
    public ResponseEntity<TransferenciaResponseDTO> consultarTransferencia(
            @PathVariable String codigoOperacao) {

        try {
            TransferenciaResponseDTO response = transferenciaService.consultarPorCodigo(codigoOperacao);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // Health check
    @GetMapping("/health")
    public ResponseEntity<String> healthCheck() {
        return ResponseEntity.ok("API Transferências - Online");
    }
}
