package com.cosecha.reportes.repository;

import com.cosecha.reportes.model.MaestroCatalogo;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MaestroCatalogoRepository extends JpaRepository<MaestroCatalogo, Long> {
    List<MaestroCatalogo> findByTipo(String tipo);

    void deleteByTipo(String tipo);
}