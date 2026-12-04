package com.cosecha.reportes.repository;

import com.cosecha.reportes.model.Asistencia;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AsistenciaRepository extends JpaRepository<Asistencia, Long> {
    Optional<Asistencia> findByFechaAndUsuarioId(LocalDate fecha, Long usuarioId);

    List<Asistencia> findByFechaBetween(LocalDate desde, LocalDate hasta);

    List<Asistencia> findByFechaBetweenAndUsuarioId(LocalDate desde, LocalDate hasta, Long usuarioId);
}