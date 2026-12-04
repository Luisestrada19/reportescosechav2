package com.cosecha.reportes.repository;

import com.cosecha.reportes.model.AlmuerzoDiario;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface AlmuerzoDiarioRepository extends JpaRepository<AlmuerzoDiario, Long> {
    List<AlmuerzoDiario> findByFecha(LocalDate fecha);

    List<AlmuerzoDiario> findByFechaAndUsuarioId(LocalDate fecha, Long usuarioId);

    void deleteByFechaAndUsuarioId(LocalDate fecha, Long usuarioId);
}