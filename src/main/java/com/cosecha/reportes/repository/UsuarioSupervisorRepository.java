package com.cosecha.reportes.repository;

import com.cosecha.reportes.model.UsuarioSupervisor;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface UsuarioSupervisorRepository extends JpaRepository<UsuarioSupervisor, Long> {
    List<UsuarioSupervisor> findByUsuarioId(Long usuarioId);

    void deleteByUsuarioId(Long usuarioId);
}