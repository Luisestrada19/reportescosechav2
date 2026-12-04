package com.cosecha.reportes.repository;

import com.cosecha.reportes.model.ReporteCosecha;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ReporteCosechaRepository extends JpaRepository<ReporteCosecha, Long> {
    Optional<ReporteCosecha> findByTipoAndFechaAndUsuarioId(String tipo, LocalDate fecha, Long usuarioId);

    List<ReporteCosecha> findByTipoAndFechaBetween(String tipo, LocalDate desde, LocalDate hasta);

    List<ReporteCosecha> findByTipoAndFechaBetweenAndUsuarioId(String tipo, LocalDate desde, LocalDate hasta,
            Long usuarioId);
}