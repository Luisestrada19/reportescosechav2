package com.cosecha.reportes;

import com.cosecha.reportes.config.GlobalExceptionHandler;
import com.cosecha.reportes.controller.OperacionController;
import com.cosecha.reportes.model.AlmuerzoDiario;
import com.cosecha.reportes.model.Usuario;
import com.cosecha.reportes.repository.AlmuerzoDiarioRepository;
import com.cosecha.reportes.repository.AsistenciaRepository;
import com.cosecha.reportes.repository.MaestroPersonalRepository;
import com.cosecha.reportes.repository.ReporteCosechaRepository;
import com.cosecha.reportes.repository.TareoRepository;
import com.cosecha.reportes.repository.UsuarioRepository;
import com.cosecha.reportes.service.OperacionService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OperacionEndpointRulesTest {

        private static final String ERROR_TIPO = "Tipo de reporte inválido. Tipos permitidos: ajuste, proyeccion, kg_final.";

        @Mock
        private TareoRepository tareoRepo;
        @Mock
        private AsistenciaRepository asistenciaRepo;
        @Mock
        private AlmuerzoDiarioRepository almuerzoRepo;
        @Mock
        private ReporteCosechaRepository reporteRepo;
        @Mock
        private MaestroPersonalRepository personalRepo;
        @Mock
        private OperacionService controllerService;
        @Mock
        private UsuarioRepository usuarioRepo;

        @InjectMocks
        private OperacionService operacionService;
        @InjectMocks
        private OperacionController operacionController;

        @Test
        void obtenerAlmuerzosSiempreFiltraPorFechaYUsuarioActual() {
                LocalDate fecha = LocalDate.of(2026, 12, 3);
                List<AlmuerzoDiario> filas = List.of();
                List<String> roles = List.of("admin", "auxiliar", "supervisor");

                for (int i = 0; i < roles.size(); i++) {
                        Long usuarioId = (long) i + 1;
                        Usuario usuario = Usuario.builder().id(usuarioId).rol(roles.get(i)).build();
                        when(almuerzoRepo.findByFechaAndUsuarioId(fecha, usuarioId)).thenReturn(filas);

                        assertSame(filas, operacionService.obtenerAlmuerzos(fecha, usuario));
                }

                verify(almuerzoRepo).findByFechaAndUsuarioId(fecha, 1L);
                verify(almuerzoRepo).findByFechaAndUsuarioId(fecha, 2L);
                verify(almuerzoRepo).findByFechaAndUsuarioId(fecha, 3L);
                verify(almuerzoRepo, never()).findByFecha(fecha);
        }

        @Test
        void tiposDeReporteSeNormalizanSinDistinguirMayusculas() {
                LocalDate fecha = LocalDate.of(2026, 12, 3);
                when(reporteRepo.findByTipoAndFechaAndUsuarioId("ajuste", fecha, 7L)).thenReturn(Optional.empty());

                assertEquals(Optional.empty(), operacionService.obtenerReporte("AJUSTE", fecha, 7L));
                verify(reporteRepo).findByTipoAndFechaAndUsuarioId("ajuste", fecha, 7L);
        }

        @Test
        void tipoInvalidoSeRechazaEnControllerYEnTodosLosMetodosDeServicio() {
                IllegalArgumentException controllerError = assertThrows(IllegalArgumentException.class,
                                () -> operacionController.obtenerReporte("otro", null, null, null));
                assertEquals(ERROR_TIPO, controllerError.getMessage());

                assertThrows(IllegalArgumentException.class,
                                () -> operacionController.consolidadoReporte("otro", null, null, null));
                assertThrows(IllegalArgumentException.class,
                                () -> operacionController.guardarReporte("otro", null, null));

                assertThrows(IllegalArgumentException.class,
                                () -> operacionService.obtenerReporte("otro", null, null));
                assertThrows(IllegalArgumentException.class,
                                () -> operacionService.consultarReportes("otro", null, null, null));
                assertThrows(IllegalArgumentException.class,
                                () -> operacionService.guardarReporte(null, "otro", null, null, null));

                ResponseEntity<?> response = new GlobalExceptionHandler().manejarErrorNegocio(controllerError);
                assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
                assertTrue(response.getBody().toString().contains(ERROR_TIPO));
                verifyNoInteractions(controllerService, usuarioRepo, reporteRepo);
        }
}
