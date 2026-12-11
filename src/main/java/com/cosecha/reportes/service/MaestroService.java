package com.cosecha.reportes.service;

import com.cosecha.reportes.model.*;
import com.cosecha.reportes.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MaestroService {

    private static final int PERSONAL_BATCH_SIZE = 1_000;

    private final MaestroZonaFundoRepository zonaFundoRepo;
    private final MaestroPersonalRepository personalRepo;
    private final MaestroLaborRepository laborRepo;
    private final MaestroCicloRepository cicloRepo;
    private final MaestroCatalogoRepository catalogoRepo;
    private final UsuarioSupervisorRepository supervisorRepo;
    private final UsuarioPersonalFijoRepository personalFijoRepo;
    private final JdbcTemplate jdbcTemplate;

    public Map<String, Object> obtenerTodoParaUsuario(Long usuarioId) {
        Map<String, Object> data = new HashMap<>();

        // 1. Zonas y Fundos agrupados
        List<MaestroZonaFundo> zfList = zonaFundoRepo.findAll();
        Map<String, List<String>> zonasFundos = new LinkedHashMap<>();
        for (MaestroZonaFundo zf : zfList) {
            zonasFundos.computeIfAbsent(zf.getZona(), k -> new ArrayList<>()).add(zf.getFundo());
        }
        data.put("zonasFundos", zonasFundos);

        // 2. Personal (Mapa DNI -> {nombre, estado})
        Map<String, Map<String, String>> personalMap = new HashMap<>();
        for (MaestroPersonal p : personalRepo.findAll()) {
            Map<String, String> info = new HashMap<>();
            info.put("nombre", p.getNombre());
            info.put("estado", p.getEstado());
            personalMap.put(p.getDni(), info);
        }
        data.put("personal", personalMap);

        // 3. Labores
        data.put("labores", laborRepo.findAll());

        // 4. Ciclos
        data.put("ciclos", cicloRepo.findAll());

        // 5. Formatos y Destinos
        List<String> formatos = catalogoRepo.findByTipo("FORMATO").stream()
                .map(MaestroCatalogo::getValor).collect(Collectors.toList());
        List<String> destinos = catalogoRepo.findByTipo("DESTINO").stream()
                .map(MaestroCatalogo::getValor).collect(Collectors.toList());
        data.put("formatos", formatos);
        data.put("destinos", destinos);

        // 6. Maestros personales del usuario
        data.put("supervisores", supervisorRepo.findByUsuarioId(usuarioId));
        data.put("personalFijo", personalFijoRepo.findByUsuarioId(usuarioId));

        return data;
    }

    @Transactional
    public void reemplazarZonasFundos(List<MaestroZonaFundo> lista) {
        zonaFundoRepo.deleteAllInBatch();
        zonaFundoRepo.saveAll(lista);
    }

    @Transactional
    public void reemplazarPersonal(List<MaestroPersonal> lista) {
        jdbcTemplate.update("DELETE FROM maestro_personal");

        String sql = "INSERT INTO maestro_personal (dni, nombre, estado) VALUES (?, ?, ?)";
        for (int start = 0; start < lista.size(); start += PERSONAL_BATCH_SIZE) {
            int end = Math.min(start + PERSONAL_BATCH_SIZE, lista.size());
            List<Object[]> batch = new ArrayList<>(end - start);
            for (MaestroPersonal personal : lista.subList(start, end)) {
                batch.add(new Object[] { personal.getDni(), personal.getNombre(), personal.getEstado() });
            }
            jdbcTemplate.batchUpdate(sql, batch);
        }
    }

    @Transactional
    public void reemplazarLabores(List<MaestroLabor> lista) {
        laborRepo.deleteAllInBatch();
        laborRepo.saveAll(lista);
    }

    @Transactional
    public MaestroLabor guardarLabor(MaestroLabor labor) {
        String codigo = labor.getCodigo() == null ? "" : labor.getCodigo().trim();
        String nombre = labor.getNombre() == null ? "" : labor.getNombre().trim();
        if (codigo.isEmpty() || nombre.isEmpty()) {
            throw new IllegalArgumentException("El código y el nombre de la labor son obligatorios.");
        }
        if (laborRepo.existsById(codigo)) {
            throw new IllegalArgumentException("Ya existe una labor con ese código.");
        }
        labor.setCodigo(codigo);
        labor.setNombre(nombre);
        return laborRepo.save(labor);
    }

    @Transactional
    public MaestroLabor actualizarLabor(String codigoActual, MaestroLabor labor) {
        String codigoAnterior = codigoActual == null ? "" : codigoActual.trim();
        String codigoNuevo = labor.getCodigo() == null ? "" : labor.getCodigo().trim();
        String nombre = labor.getNombre() == null ? "" : labor.getNombre().trim();
        if (codigoAnterior.isEmpty() || codigoNuevo.isEmpty() || nombre.isEmpty()) {
            throw new IllegalArgumentException("El código y el nombre de la labor son obligatorios.");
        }
        MaestroLabor existente = laborRepo.findById(codigoAnterior)
                .orElseThrow(() -> new NoSuchElementException("Labor no encontrada."));
        if (!codigoAnterior.equals(codigoNuevo) && laborRepo.existsById(codigoNuevo)) {
            throw new IllegalArgumentException("Ya existe una labor con ese código.");
        }
        if (!codigoAnterior.equals(codigoNuevo)) {
            laborRepo.delete(existente);
            laborRepo.flush();
        }
        existente.setCodigo(codigoNuevo);
        existente.setNombre(nombre);
        return laborRepo.save(existente);
    }

    @Transactional
    public void eliminarLabor(String codigo) {
        String codigoNormalizado = codigo == null ? "" : codigo.trim();
        MaestroLabor existente = laborRepo.findById(codigoNormalizado)
                .orElseThrow(() -> new NoSuchElementException("Labor no encontrada."));
        laborRepo.delete(existente);
    }

    @Transactional
    public void reemplazarCiclos(List<MaestroCiclo> lista) {
        cicloRepo.deleteAllInBatch();
        cicloRepo.saveAll(lista);
    }

    @Transactional
    public void reemplazarCatalogo(String tipo, List<String> valores) {
        String tipoNormalizado = tipo.trim().toUpperCase(Locale.ROOT);
        catalogoRepo.deleteByTipo(tipoNormalizado);
        catalogoRepo.flush();

        Set<String> valoresUnicos = valores.stream()
                .filter(v -> v != null && !v.isBlank())
                .map(String::trim)
                .collect(Collectors.toCollection(LinkedHashSet::new));
        List<MaestroCatalogo> nuevos = valoresUnicos.stream()
                .map(v -> MaestroCatalogo.builder().tipo(tipoNormalizado).valor(v).build())
                .collect(Collectors.toList());
        catalogoRepo.saveAll(nuevos);
    }

    @Transactional
    public List<UsuarioSupervisor> guardarSupervisoresUsuario(Long usuarioId, List<UsuarioSupervisor> lista) {
        supervisorRepo.deleteByUsuarioId(usuarioId);
        lista.forEach(item -> {
            item.setId(null);
            item.setUsuarioId(usuarioId);
        });
        return supervisorRepo.saveAll(lista);
    }

    @Transactional
    public List<UsuarioPersonalFijo> guardarPersonalFijoUsuario(Long usuarioId, List<UsuarioPersonalFijo> lista) {
        personalFijoRepo.deleteByUsuarioId(usuarioId);
        lista.forEach(item -> {
            item.setId(null);
            item.setUsuarioId(usuarioId);
        });
        return personalFijoRepo.saveAll(lista);
    }
}