package com.cosecha.reportes;

import com.cosecha.reportes.model.MaestroCatalogo;
import com.cosecha.reportes.repository.MaestroCatalogoRepository;
import com.cosecha.reportes.service.MaestroService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;

@DataJpaTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:catalogos;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password="
})
class MaestroCatalogoReplacementTest {

    @Autowired
    private MaestroCatalogoRepository catalogoRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void reemplazaFormatosYDestinosConservandoLosExistentesYAgregandoLosNuevos() {
        catalogoRepository.saveAllAndFlush(List.of(
                MaestroCatalogo.builder().tipo("FORMATO").valor("Bulk").build(),
                MaestroCatalogo.builder().tipo("FORMATO").valor("Hand Packed").build(),
                MaestroCatalogo.builder().tipo("DESTINO").valor("USA").build(),
                MaestroCatalogo.builder().tipo("DESTINO").valor("EU/USA").build()));
        MaestroService maestroService = new MaestroService(
                null, null, null, null, catalogoRepository, null, null, jdbcTemplate);

        maestroService.reemplazarCatalogo("formato", List.of("Granel", "Bulk", "Granel"));
        maestroService.reemplazarCatalogo("destino", List.of("EU", "USA", "EU"));

        assertEquals(Set.of("Granel", "Bulk"), valoresDe("FORMATO"));
        assertEquals(Set.of("EU", "USA"), valoresDe("DESTINO"));
    }

    private Set<String> valoresDe(String tipo) {
        return catalogoRepository.findByTipo(tipo).stream()
                .map(MaestroCatalogo::getValor)
                .collect(Collectors.toSet());
    }
}
