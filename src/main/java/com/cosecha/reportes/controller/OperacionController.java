package com.cosecha.reportes.controller;

import com.cosecha.reportes.model.*;
import com.cosecha.reportes.repository.UsuarioRepository;
import com.cosecha.reportes.service.OperacionService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@RestController
@RequestMapping("/api/operaciones")
@RequiredArgsConstructor
public class OperacionController {

    private static final Set<String> TIPOS_REPORTE = Set.of("ajuste", "proyeccion", "kg_final");

    private final OperacionService operacionService;
    private final UsuarioRepository usuarioRepo;

    private static String validarTipoReporte(String tipo) {
        String normalizado = tipo == null ? "" : tipo.trim().toLowerCase(Locale.ROOT);
        if (!TIPOS_REPORTE.contains(normalizado)) {
            throw new IllegalArgumentException(
                    "Tipo de reporte inválido. Tipos permitidos: ajuste, proyeccion, kg_final.");
        }
        return normalizado;
    }

    private Usuario getUsuarioActual(Authentication auth) {
        return usuarioRepo.findByNombre(auth.getName())
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));
    }

    // ==================== TAREO ====================

    @GetMapping("/tareo")
    public ResponseEntity<?> obtenerTareo(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha,
            @RequestParam(required = false) Long usuarioId,
            Authentication auth) {
        Usuario u = getUsuarioActual(auth);
        Long targetId = ("admin".equalsIgnoreCase(u.getRol()) && usuarioId != null) ? usuarioId : u.getId();
        return ResponseEntity.ok(operacionService.obtenerTareo(fecha, targetId).orElse(null));
    }

    @GetMapping("/tareo/consolidado")
    public ResponseEntity<List<Tareo>> consolidadoTareo(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            Authentication auth) {
        return ResponseEntity.ok(operacionService.consultarTareos(desde, hasta, getUsuarioActual(auth)));
    }

    @PostMapping("/tareo")
    public ResponseEntity<Tareo> guardarTareo(@RequestBody TareoRequest req, Authentication auth) {
        Usuario u = getUsuarioActual(auth);
        return ResponseEntity.ok(operacionService.guardarTareo(u, req.getFecha(), req.getFilas(), req.getUsuarioId()));
    }

    @DeleteMapping("/tareo")
    public ResponseEntity<?> eliminarTareo(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha,
            @RequestParam(required = false) Long usuarioId, Authentication auth) {
        operacionService.eliminarTareo(getUsuarioActual(auth), fecha, usuarioId);
        return ResponseEntity.ok(java.util.Map.of("ok", true));
    }

    // ==================== ASISTENCIA ====================

    @GetMapping("/asistencia")
    public ResponseEntity<?> obtenerAsistencia(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha,
            @RequestParam(required = false) Long usuarioId,
            Authentication auth) {
        Usuario u = getUsuarioActual(auth);
        Long targetId = ("admin".equalsIgnoreCase(u.getRol()) && usuarioId != null) ? usuarioId : u.getId();
        return ResponseEntity.ok(operacionService.obtenerAsistencia(fecha, targetId).orElse(null));
    }

    @GetMapping("/asistencia/consolidado")
    public ResponseEntity<List<Asistencia>> consolidadoAsistencia(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            Authentication auth) {
        return ResponseEntity.ok(operacionService.consultarAsistencias(desde, hasta, getUsuarioActual(auth)));
    }

    @PostMapping("/asistencia")
    public ResponseEntity<Asistencia> guardarAsistencia(@RequestBody AsistenciaRequest req, Authentication auth) {
        Usuario u = getUsuarioActual(auth);
        return ResponseEntity
                .ok(operacionService.guardarAsistencia(u, req.getFecha(), req.getFilas(), req.getUsuarioId()));
    }

    @DeleteMapping("/asistencia")
    public ResponseEntity<?> eliminarAsistencia(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha,
            @RequestParam(required = false) Long usuarioId, Authentication auth) {
        operacionService.eliminarAsistencia(getUsuarioActual(auth), fecha, usuarioId);
        return ResponseEntity.ok(java.util.Map.of("ok", true));
    }

    // ==================== ALMUERZOS ====================

    @GetMapping("/almuerzos")
    public ResponseEntity<List<AlmuerzoDiario>> obtenerAlmuerzos(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha,
            Authentication auth) {
        return ResponseEntity.ok(operacionService.obtenerAlmuerzos(fecha, getUsuarioActual(auth)));
    }

    @PostMapping("/almuerzos")
    public ResponseEntity<List<AlmuerzoDiario>> guardarAlmuerzos(@RequestBody AlmuerzoRequest req,
            Authentication auth) {
        Usuario u = getUsuarioActual(auth);
        return ResponseEntity
                .ok(operacionService.guardarAlmuerzos(u, req.getFecha(), req.getFilas(), req.getUsuarioId()));
    }

    @DeleteMapping("/almuerzos")
    public ResponseEntity<?> eliminarAlmuerzos(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha,
            @RequestParam(required = false) Long usuarioId, Authentication auth) {
        operacionService.eliminarAlmuerzos(getUsuarioActual(auth), fecha, usuarioId);
        return ResponseEntity.ok(java.util.Map.of("ok", true));
    }

    // ==================== REPORTES COSECHA (AJUSTE / PROYECCION / KG_FINAL)
    // ====================

    @GetMapping("/reportes/{tipo}")
    public ResponseEntity<?> obtenerReporte(
            @PathVariable String tipo,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha,
            @RequestParam(required = false) Long usuarioId,
            Authentication auth) {
        String tipoValidado = validarTipoReporte(tipo);
        Usuario u = getUsuarioActual(auth);
        Long targetId = ("admin".equalsIgnoreCase(u.getRol()) && usuarioId != null) ? usuarioId : u.getId();
        return ResponseEntity.ok(operacionService.obtenerReporte(tipoValidado, fecha, targetId).orElse(null));
    }

    @GetMapping("/reportes/{tipo}/consolidado")
    public ResponseEntity<List<ReporteCosecha>> consolidadoReporte(
            @PathVariable String tipo,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            Authentication auth) {
        String tipoValidado = validarTipoReporte(tipo);
        return ResponseEntity
                .ok(operacionService.consultarReportes(tipoValidado, desde, hasta, getUsuarioActual(auth)));
    }

    @PostMapping("/reportes/{tipo}")
    public ResponseEntity<ReporteCosecha> guardarReporte(
            @PathVariable String tipo,
            @RequestBody ReporteRequest req,
            Authentication auth) {
        String tipoValidado = validarTipoReporte(tipo);
        Usuario u = getUsuarioActual(auth);
        return ResponseEntity
                .ok(operacionService.guardarReporte(u, tipoValidado, req.getFecha(), req.getFilas(),
                        req.getUsuarioId()));
    }

    @DeleteMapping("/reportes/{tipo}")
    public ResponseEntity<?> eliminarReporte(
            @PathVariable String tipo,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha,
            @RequestParam(required = false) Long usuarioId, Authentication auth) {
        String tipoValidado = validarTipoReporte(tipo);
        operacionService.eliminarReporte(getUsuarioActual(auth), tipoValidado, fecha, usuarioId);
        return ResponseEntity.ok(java.util.Map.of("ok", true));
    }

    // ==================== DTOs INTERNOS ====================

    @Data
    public static class TareoRequest {
        private LocalDate fecha;
        private Long usuarioId;
        private List<TareoDetalle> filas;
    }

    @Data
    public static class AsistenciaRequest {
        private LocalDate fecha;
        private Long usuarioId;
        private List<AsistenciaDetalle> filas;
    }

    @Data
    public static class AlmuerzoRequest {
        private LocalDate fecha;
        private Long usuarioId;
        private List<AlmuerzoDiario> filas;
    }

    @Data
    public static class ReporteRequest {
        private LocalDate fecha;
        private Long usuarioId;
        private List<ReporteCosechaDetalle> filas;
    }
}