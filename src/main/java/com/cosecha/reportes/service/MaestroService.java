package com.cosecha.reportes.service;

import com.cosecha.reportes.model.*;
import com.cosecha.reportes.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MaestroService {

    private final MaestroZonaFundoRepository zonaFundoRepo;
    private final MaestroPersonalRepository personalRepo;
    private final MaestroLaborRepository laborRepo;
    private final MaestroCicloRepository cicloRepo;
    private final MaestroCatalogoRepository catalogoRepo;
    private final UsuarioSupervisorRepository supervisorRepo;
    private final UsuarioPersonalFijoRepository personalFijoRepo;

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
        personalRepo.deleteAllInBatch();
        personalRepo.saveAll(lista);
    }

    @Transactional
    public void reemplazarLabores(List<MaestroLabor> lista) {
        laborRepo.deleteAllInBatch();
        laborRepo.saveAll(lista);
    }

    @Transactional
    public void reemplazarCiclos(List<MaestroCiclo> lista) {
        cicloRepo.deleteAllInBatch();
        cicloRepo.saveAll(lista);
    }

    @Transactional
    public void reemplazarCatalogo(String tipo, List<String> valores) {
        catalogoRepo.deleteByTipo(tipo.toUpperCase());
        List<MaestroCatalogo> nuevos = valores.stream()
                .filter(v -> v != null && !v.isBlank())
                .map(v -> MaestroCatalogo.builder().tipo(tipo.toUpperCase()).valor(v.trim()).build())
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