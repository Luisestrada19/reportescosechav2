package com.cosecha.reportes;

import com.cosecha.reportes.model.MaestroPersonal;
import com.cosecha.reportes.service.MaestroService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class MaestroServiceBatchTest {

    private JdbcTemplate jdbcTemplate;
    private TransactionTemplate transaction;
    private MaestroService maestroService;

    @BeforeEach
    void prepararBaseDeDatosEnMemoria() {
        DriverManagerDataSource dataSource = new DriverManagerDataSource();
        dataSource.setDriverClassName("org.h2.Driver");
        dataSource.setUrl("jdbc:h2:mem:maestro-" + UUID.randomUUID() + ";DB_CLOSE_DELAY=-1");
        dataSource.setUsername("sa");
        dataSource.setPassword("");

        jdbcTemplate = new JdbcTemplate(dataSource);
        jdbcTemplate.execute("""
                CREATE TABLE maestro_personal (
                    dni VARCHAR(8) PRIMARY KEY,
                    nombre VARCHAR(180) NOT NULL,
                    estado VARCHAR(30) NOT NULL
                )
                """);
        transaction = new TransactionTemplate(new DataSourceTransactionManager(dataSource));
        maestroService = new MaestroService(null, null, null, null, null, null, null, jdbcTemplate);
    }

    @Test
    void reemplazaMasDeDoceMilTrabajadoresYConservaTodosLosRegistros() {
        jdbcTemplate.update(
                "INSERT INTO maestro_personal (dni, nombre, estado) VALUES (?, ?, ?)",
                "99999999", "TRABAJADOR ANTERIOR", "ACTIVO");
        List<MaestroPersonal> trabajadores = crearTrabajadores(12_050);

        transaction.executeWithoutResult(status -> maestroService.reemplazarPersonal(trabajadores));

        assertEquals(12_050, contarTrabajadores());
        assertEquals("TRABAJADOR 0", nombreDe("00000000"));
        assertEquals("TRABAJADOR 12049", nombreDe("00012049"));
        assertEquals(0, contarPorDni("99999999"));
    }

    @Test
    void revierteElReemplazoCompletoSiUnLoteContieneUnDniDuplicado() {
        jdbcTemplate.update(
                "INSERT INTO maestro_personal (dni, nombre, estado) VALUES (?, ?, ?)",
                "99999999", "TRABAJADOR ANTERIOR", "ACTIVO");
        List<MaestroPersonal> trabajadores = crearTrabajadores(1_000);
        trabajadores.add(MaestroPersonal.builder()
                .dni("00000000")
                .nombre("DNI DUPLICADO")
                .estado("ACTIVO")
                .build());

        assertThrows(DuplicateKeyException.class, () ->
                transaction.executeWithoutResult(status -> maestroService.reemplazarPersonal(trabajadores)));

        assertEquals(1, contarTrabajadores());
        assertEquals("TRABAJADOR ANTERIOR", nombreDe("99999999"));
    }

    private List<MaestroPersonal> crearTrabajadores(int total) {
        return new ArrayList<>(IntStream.range(0, total)
                .mapToObj(i -> MaestroPersonal.builder()
                        .dni(String.format("%08d", i))
                        .nombre("TRABAJADOR " + i)
                        .estado("ACTIVO")
                        .build())
                .toList());
    }

    private int contarTrabajadores() {
        return jdbcTemplate.queryForObject("SELECT COUNT(*) FROM maestro_personal", Integer.class);
    }

    private String nombreDe(String dni) {
        return jdbcTemplate.queryForObject(
                "SELECT nombre FROM maestro_personal WHERE dni = ?", String.class, dni);
    }

    private int contarPorDni(String dni) {
        return jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM maestro_personal WHERE dni = ?", Integer.class, dni);
    }
}
