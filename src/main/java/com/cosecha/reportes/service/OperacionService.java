package com.cosecha.reportes.service;

import com.cosecha.reportes.model.*;
import com.cosecha.reportes.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OperacionService {

    private static final ZoneId ZONA_PERU = ZoneId.of("America/Lima");

    private final TareoRepository tareoRepo;
    private final AsistenciaRepository asistenciaRepo;
    private final AlmuerzoDiarioRepository almuerzoRepo;
    private final ReporteCosechaRepository reporteRepo;
    private final MaestroPersonalRepository personalRepo;

    private LocalDate hoyPeru() {
        return LocalDate.now(ZONA_PERU);
    }

    private void validarPermisoEscritura(Usuario u, String tipo, LocalDate fecha) {
        String rol = u.getRol().toLowerCase();
        if ("auxiliar".equals(rol)) {
            throw new RuntimeException("El rol Auxiliar es de solo lectura.");
        }
        if ("admin".equals(rol)) {
            return; // El administrador puede editar cualquier fecha
        }
        LocalDate hoy = hoyPeru();
        if ("proyeccion".equalsIgnoreCase(tipo)) {
            if (fecha.isBefore(hoy)) {
                throw new RuntimeException("Solo puedes registrar o editar proyecciones desde hoy en adelante.");
            }
        } else {
            if (!fecha.equals(hoy)) {
                throw new RuntimeException("Solo puedes registrar o editar datos del día de hoy (" + hoy + ").");
            }
        }
    }

    // ==================== 1. TAREO ====================

    public Optional<Tareo> obtenerTareo(LocalDate fecha, Long usuarioId) {
        return tareoRepo.findByFechaAndUsuarioId(fecha, usuarioId);
    }

    public List<Tareo> consultarTareos(LocalDate desde, LocalDate hasta, Usuario u) {
        List<Tareo> lista = "supervisor".equalsIgnoreCase(u.getRol())
                ? tareoRepo.findByFechaBetweenAndUsuarioId(desde, hasta, u.getId())
                : tareoRepo.findByFechaBetween(desde, hasta);
        return filtrarPorAlcanceUsuario(lista, u, Tareo::getZona, Tareo::getFundo);
    }

    @Transactional
    public Tareo guardarTareo(Usuario u, LocalDate fecha, List<TareoDetalle> filasRequest, Long targetUsuarioId) {
        validarPermisoEscritura(u, "tareo", fecha);
        Long dueñoId = ("admin".equalsIgnoreCase(u.getRol()) && targetUsuarioId != null) ? targetUsuarioId : u.getId();

        Tareo tareo = tareoRepo.findByFechaAndUsuarioId(fecha, dueñoId)
                .orElseGet(() -> Tareo.builder()
                        .fecha(fecha)
                        .usuarioId(dueñoId)
                        .usuarioNombre(u.getNombre())
                        .zona(u.getZona())
                        .fundo(u.getFundo())
                        .build());

        tareo.setActualizadoEn(LocalDateTime.now(ZONA_PERU));
        tareo.getFilas().clear();

        Map<String, MaestroPersonal> padrón = personalRepo.findAll().stream()
                .collect(Collectors.toMap(MaestroPersonal::getDni, p -> p, (a, b) -> a));

        for (TareoDetalle item : filasRequest) {
            if (item.getDni() == null || item.getDni().isBlank())
                continue;
            String dni = item.getDni().trim();
            MaestroPersonal mp = padrón.get(dni);

            boolean sinContrato = (mp == null);
            String nombre = sinContrato
                    ? (item.getNombre() != null && !item.getNombre().isBlank() ? item.getNombre().trim()
                            : "NO TIENE CONTRATO")
                    : mp.getNombre();
            String estado = sinContrato ? "SIN CONTRATO" : mp.getEstado();

            TareoDetalle det = TareoDetalle.builder()
                    .tareo(tareo)
                    .dni(dni)
                    .nombre(nombre)
                    .estado(estado)
                    .sinContrato(sinContrato)
                    .labor(item.getLabor())
                    .codigo(item.getCodigo())
                    .horas(item.getHoras() != null ? item.getHoras() : 0.0)
                    .build();
            tareo.getFilas().add(det);
        }

        return tareoRepo.save(tareo);
    }

    @Transactional
    public void eliminarTareo(Usuario u, LocalDate fecha, Long targetUsuarioId) {
        validarPermisoEscritura(u, "tareo", fecha);
        Long dueñoId = ("admin".equalsIgnoreCase(u.getRol()) && targetUsuarioId != null) ? targetUsuarioId : u.getId();
        tareoRepo.findByFechaAndUsuarioId(fecha, dueñoId).ifPresent(tareoRepo::delete);
    }

    // ==================== 2. ASISTENCIA ====================

    public Optional<Asistencia> obtenerAsistencia(LocalDate fecha, Long usuarioId) {
        return asistenciaRepo.findByFechaAndUsuarioId(fecha, usuarioId);
    }

    public List<Asistencia> consultarAsistencias(LocalDate desde, LocalDate hasta, Usuario u) {
        List<Asistencia> lista = "supervisor".equalsIgnoreCase(u.getRol())
                ? asistenciaRepo.findByFechaBetweenAndUsuarioId(desde, hasta, u.getId())
                : asistenciaRepo.findByFechaBetween(desde, hasta);
        return filtrarPorAlcanceUsuario(lista, u, Asistencia::getZona, Asistencia::getFundo);
    }

    @Transactional
    public Asistencia guardarAsistencia(Usuario u, LocalDate fecha, List<AsistenciaDetalle> filasRequest,
            Long targetUsuarioId) {
        validarPermisoEscritura(u, "asistencia", fecha);
        Long dueñoId = ("admin".equalsIgnoreCase(u.getRol()) && targetUsuarioId != null) ? targetUsuarioId : u.getId();

        Asistencia asistencia = asistenciaRepo.findByFechaAndUsuarioId(fecha, dueñoId)
                .orElseGet(() -> Asistencia.builder()
                        .fecha(fecha)
                        .usuarioId(dueñoId)
                        .usuarioNombre(u.getNombre())
                        .zona(u.getZona())
                        .fundo(u.getFundo())
                        .build());

        asistencia.setActualizadoEn(LocalDateTime.now(ZONA_PERU));
        asistencia.getFilas().clear();

        for (AsistenciaDetalle item : filasRequest) {
            AsistenciaDetalle det = AsistenciaDetalle.builder()
                    .asistencia(asistencia)
                    .fundo(item.getFundo())
                    .grupo(item.getGrupo())
                    .supervisor(item.getSupervisor())
                    .cosecha(nz(item.getCosecha()))
                    .supCiclo(nz(item.getSupCiclo()))
                    .supCuadrilla(nz(item.getSupCuadrilla()))
                    .jabero(nz(item.getJabero()))
                    .limpieza(nz(item.getLimpieza()))
                    .riego(nz(item.getRiego()))
                    .otros(nz(item.getOtros()))
                    .build();
            asistencia.getFilas().add(det);
        }

        return asistenciaRepo.save(asistencia);
    }

    @Transactional
    public void eliminarAsistencia(Usuario u, LocalDate fecha, Long targetUsuarioId) {
        validarPermisoEscritura(u, "asistencia", fecha);
        Long dueñoId = ("admin".equalsIgnoreCase(u.getRol()) && targetUsuarioId != null) ? targetUsuarioId : u.getId();
        asistenciaRepo.findByFechaAndUsuarioId(fecha, dueñoId).ifPresent(asistenciaRepo::delete);
    }

    // ==================== 3. ALMUERZOS ====================

    public List<AlmuerzoDiario> obtenerAlmuerzos(LocalDate fecha, Usuario u) {
        return almuerzoRepo.findByFechaAndUsuarioId(fecha, u.getId());
    }

    @Transactional
    public List<AlmuerzoDiario> guardarAlmuerzos(Usuario u, LocalDate fecha, List<AlmuerzoDiario> filasRequest,
            Long targetUsuarioId) {
        validarPermisoEscritura(u, "almuerzos", fecha);
        Long dueñoId = ("admin".equalsIgnoreCase(u.getRol()) && targetUsuarioId != null) ? targetUsuarioId : u.getId();

        almuerzoRepo.deleteByFechaAndUsuarioId(fecha, dueñoId);
        List<AlmuerzoDiario> nuevos = new ArrayList<>();
        for (AlmuerzoDiario item : filasRequest) {
            nuevos.add(AlmuerzoDiario.builder()
                    .fecha(fecha)
                    .usuarioId(dueñoId)
                    .grupo(item.getGrupo())
                    .supervisor(item.getSupervisor())
                    .almuerzos(nz(item.getAlmuerzos()))
                    .comedor(nz(item.getComedor()))
                    .build());
        }
        return almuerzoRepo.saveAll(nuevos);
    }

    @Transactional
    public void eliminarAlmuerzos(Usuario u, LocalDate fecha, Long targetUsuarioId) {
        validarPermisoEscritura(u, "almuerzos", fecha);
        Long dueñoId = ("admin".equalsIgnoreCase(u.getRol()) && targetUsuarioId != null) ? targetUsuarioId : u.getId();
        almuerzoRepo.deleteByFechaAndUsuarioId(fecha, dueñoId);
    }

    // ==================== 4. REPORTES COSECHA (AJUSTE / PROYECCION / KG_FINAL)
    // ====================

    private static final Set<String> TIPOS_REPORTE = Set.of("ajuste", "proyeccion", "kg_final");

    private String validarTipoReporte(String tipo) {
        String normalizado = tipo == null ? "" : tipo.trim().toLowerCase(Locale.ROOT);
        if (!TIPOS_REPORTE.contains(normalizado)) {
            throw new IllegalArgumentException(
                    "Tipo de reporte inválido. Tipos permitidos: ajuste, proyeccion, kg_final.");
        }
        return normalizado;
    }

    public Optional<ReporteCosecha> obtenerReporte(String tipo, LocalDate fecha, Long usuarioId) {
        String tipoValidado = validarTipoReporte(tipo);
        return reporteRepo.findByTipoAndFechaAndUsuarioId(tipoValidado, fecha, usuarioId);
    }

    public List<ReporteCosecha> consultarReportes(String tipo, LocalDate desde, LocalDate hasta, Usuario u) {
        String t = validarTipoReporte(tipo);
        List<ReporteCosecha> lista = "supervisor".equalsIgnoreCase(u.getRol())
                ? reporteRepo.findByTipoAndFechaBetweenAndUsuarioId(t, desde, hasta, u.getId())
                : reporteRepo.findByTipoAndFechaBetween(t, desde, hasta);
        return filtrarPorAlcanceUsuario(lista, u, ReporteCosecha::getZona, ReporteCosecha::getFundo);
    }

    @Transactional
    public ReporteCosecha guardarReporte(Usuario u, String tipo, LocalDate fecha,
            List<ReporteCosechaDetalle> filasRequest, Long targetUsuarioId) {
        String t = validarTipoReporte(tipo);
        validarPermisoEscritura(u, t, fecha);
        Long dueñoId = ("admin".equalsIgnoreCase(u.getRol()) && targetUsuarioId != null) ? targetUsuarioId : u.getId();

        ReporteCosecha rep = reporteRepo.findByTipoAndFechaAndUsuarioId(t, fecha, dueñoId)
                .orElseGet(() -> ReporteCosecha.builder()
                        .tipo(t)
                        .fecha(fecha)
                        .usuarioId(dueñoId)
                        .usuarioNombre(u.getNombre())
                        .zona(u.getZona())
                        .fundo(u.getFundo())
                        .build());

        rep.setActualizadoEn(LocalDateTime.now(ZONA_PERU));
        rep.getFilas().clear();

        for (ReporteCosechaDetalle item : filasRequest) {
            double ha = nz(item.getHa());
            double kgHa = nz(item.getKgHa());
            double kilos = nz(item.getKilos());
            double jornales = nz(item.getJornales());

            if ("kg_final".equals(t)) {
                kgHa = ha > 0 ? redondear(kilos / ha, 2) : 0.0;
            } else {
                kilos = redondear(ha * kgHa, 2);
            }

            double prom = jornales > 0 ? redondear(kilos / jornales, 2) : 0.0;
            double jnHa = ha > 0 ? redondear(jornales / ha, 2) : 0.0;
            double hraNet = calcularHorasNetas(item.getHraInicio(), item.getHraFin());

            ReporteCosechaDetalle det = ReporteCosechaDetalle.builder()
                    .reporte(rep)
                    .fundo(item.getFundo())
                    .modulo(item.getModulo())
                    .variedad(item.getVariedad())
                    .ciclo(item.getCiclo())
                    .formato(item.getFormato())
                    .destino(item.getDestino())
                    .frecuencia(nz(item.getFrecuencia()))
                    .ha(ha)
                    .kgHa(kgHa)
                    .jornales(jornales)
                    .kilos(kilos)
                    .prom(prom)
                    .jnHa(jnHa)
                    .hraInicio(item.getHraInicio())
                    .hraFin(item.getHraFin())
                    .hraNet(hraNet)
                    .responsable(item.getResponsable())
                    .build();
            rep.getFilas().add(det);
        }

        return reporteRepo.save(rep);
    }

    @Transactional
    public void eliminarReporte(Usuario u, String tipo, LocalDate fecha, Long targetUsuarioId) {
        String t = validarTipoReporte(tipo);
        validarPermisoEscritura(u, t, fecha);
        Long dueñoId = ("admin".equalsIgnoreCase(u.getRol()) && targetUsuarioId != null) ? targetUsuarioId : u.getId();
        reporteRepo.findByTipoAndFechaAndUsuarioId(t, fecha, dueñoId).ifPresent(reporteRepo::delete);
    }

    // ==================== UTILIDADES ====================

    private double calcularHorasNetas(String ini, String fin) {
        if (ini == null || fin == null || !ini.contains(":") || !fin.contains(":"))
            return 0.0;
        try {
            String[] p1 = ini.split(":");
            String[] p2 = fin.split(":");
            double h1 = Integer.parseInt(p1[0]) + Integer.parseInt(p1[1]) / 60.0;
            double h2 = Integer.parseInt(p2[0]) + Integer.parseInt(p2[1]) / 60.0;
            double diff = h2 - h1;
            if (diff <= 0)
                return 0.0;
            if (h1 < 12.0 && h2 > 12.0) {
                diff = Math.max(0.0, diff - 1.0);
            }
            return redondear(diff, 2);
        } catch (Exception e) {
            return 0.0;
        }
    }

    private <T> List<T> filtrarPorAlcanceUsuario(List<T> lista, Usuario u,
            java.util.function.Function<T, String> getZona,
            java.util.function.Function<T, String> getFundo) {
        if ("admin".equalsIgnoreCase(u.getRol()))
            return lista;
        Set<String> zonasUser = splitCsv(u.getZona());
        Set<String> fundosUser = splitCsv(u.getFundo());

        return lista.stream().filter(item -> {
            if (!zonasUser.isEmpty()) {
                Set<String> itemZonas = splitCsv(getZona.apply(item));
                if (!itemZonas.isEmpty() && Collections.disjoint(zonasUser, itemZonas))
                    return false;
            }
            if (!fundosUser.isEmpty()) {
                Set<String> itemFundos = splitCsv(getFundo.apply(item));
                if (!itemFundos.isEmpty() && Collections.disjoint(fundosUser, itemFundos))
                    return false;
            }
            return true;
        }).collect(Collectors.toList());
    }

    private Set<String> splitCsv(String val) {
        if (val == null || val.isBlank())
            return Collections.emptySet();
        return Arrays.stream(val.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toSet());
    }

    private double nz(Double v) {
        return v != null ? v : 0.0;
    }

    private double redondear(double val, int dec) {
        double f = Math.pow(10, dec);
        return Math.round(val * f) / f;
    }
}