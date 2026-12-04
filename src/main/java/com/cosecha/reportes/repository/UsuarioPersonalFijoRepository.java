package com.cosecha.reportes.repository;

import com.cosecha.reportes.model.UsuarioPersonalFijo;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface UsuarioPersonalFijoRepository extends JpaRepository<UsuarioPersonalFijo, Long> {
    List<UsuarioPersonalFijo> findByUsuarioId(Long usuarioId);

    void deleteByUsuarioId(Long usuarioId);
}