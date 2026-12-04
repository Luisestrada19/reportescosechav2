package com.cosecha.reportes.repository;

import com.cosecha.reportes.model.Tareo;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TareoRepository extends JpaRepository<Tareo, Long> {
    Optional<Tareo> findByFechaAndUsuarioId(LocalDate fecha, Long usuarioId);

    List<Tareo> findByFechaBetween(LocalDate desde, LocalDate hasta);

    List<Tareo> findByFechaBetweenAndUsuarioId(LocalDate desde, LocalDate hasta, Long usuarioId);
}