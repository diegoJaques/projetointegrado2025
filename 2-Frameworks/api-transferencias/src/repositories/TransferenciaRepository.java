package com.techmarket.transferencias.repositories;

import com.techmarket.transferencias.models.Transferencia;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

// Repository de transferencias
@Repository
public interface TransferenciaRepository extends JpaRepository<Transferencia, Long> {

    Optional<Transferencia> findByCodigoOperacao(String codigoOperacao);
}
