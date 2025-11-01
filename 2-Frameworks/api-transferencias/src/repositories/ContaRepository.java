package com.techmarket.transferencias.repositories;

import com.techmarket.transferencias.models.Conta;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

// Repository de contas
@Repository
public interface ContaRepository extends JpaRepository<Conta, Long> {

    Optional<Conta> findByNumeroConta(String numeroConta);
    Optional<Conta> findByCpf(String cpf);
}
