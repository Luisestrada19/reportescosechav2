package com.cosecha.reportes.controller;

import com.cosecha.reportes.model.*;
import com.cosecha.reportes.repository.UsuarioRepository;
import com.cosecha.reportes.service.MaestroService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/maestros")
@RequiredArgsConstructor
public class MaestroController {

    private final MaestroService maestroService;
    private final UsuarioRepository usuarioRepo;

    private Usuario getUsuarioActual(Authentication auth) {
        return usuarioRepo.findByNombre(auth.getName())
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));
    }

    @GetMapping("/init")
    public ResponseEntity<?> cargarTodo(Authentication auth) {
        Usuario u = getUsuarioActual(auth);
        return ResponseEntity.ok(maestroService.obtenerTodoParaUsuario(u.getId()));
    }

    @PostMapping("/zonas-fundos")
    public ResponseEntity<?> guardarZonasFundos(@RequestBody List<MaestroZonaFundo> lista, Authentication auth) {
        validarAdmin(auth);
        maestroService.reemplazarZonasFundos(lista);
        return ResponseEntity.ok(Map.of("ok", true, "total", lista.size()));
    }

    @PostMapping("/personal")
    public ResponseEntity<?> guardarPersonal(@RequestBody List<MaestroPersonal> lista, Authentication auth) {
        validarAdmin(auth);
        maestroService.reemplazarPersonal(lista);
        return ResponseEntity.ok(Map.of("ok", true, "total", lista.size()));
    }

    @PostMapping("/labores")
    public ResponseEntity<?> guardarLabores(@RequestBody List<MaestroLabor> lista, Authentication auth) {
        validarAdmin(auth);
        maestroService.reemplazarLabores(lista);
        return ResponseEntity.ok(Map.of("ok", true, "total", lista.size()));
    }

    @PostMapping("/labores/registro")
    public ResponseEntity<?> crearLabor(@RequestBody MaestroLabor labor, Authentication auth) {
        validarAdmin(auth);
        return ResponseEntity.ok(maestroService.guardarLabor(labor));
    }

    @PutMapping("/labores/registro/{codigo}")
    public ResponseEntity<?> actualizarLabor(@PathVariable String codigo,
            @RequestBody MaestroLabor labor, Authentication auth) {
        validarAdmin(auth);
        return ResponseEntity.ok(maestroService.actualizarLabor(codigo, labor));
    }

    @DeleteMapping("/labores/registro/{codigo}")
    public ResponseEntity<?> eliminarLabor(@PathVariable String codigo, Authentication auth) {
        validarAdmin(auth);
        maestroService.eliminarLabor(codigo);
        return ResponseEntity.ok(Map.of("ok", true));
    }

    @PostMapping("/ciclos")
    public ResponseEntity<?> guardarCiclos(@RequestBody List<MaestroCiclo> lista, Authentication auth) {
        validarAdmin(auth);
        maestroService.reemplazarCiclos(lista);
        return ResponseEntity.ok(Map.of("ok", true, "total", lista.size()));
    }

    @PostMapping("/catalogos/{tipo}")
    public ResponseEntity<?> guardarCatalogo(@PathVariable String tipo, @RequestBody List<String> valores,
            Authentication auth) {
        validarAdmin(auth);
        maestroService.reemplazarCatalogo(tipo, valores);
        return ResponseEntity.ok(Map.of("ok", true, "total", valores.size()));
    }

    @PostMapping("/mis-supervisores")
    public ResponseEntity<?> guardarMisSupervisores(@RequestBody List<UsuarioSupervisor> lista, Authentication auth) {
        Usuario u = getUsuarioActual(auth);
        return ResponseEntity.ok(maestroService.guardarSupervisoresUsuario(u.getId(), lista));
    }

    @PostMapping("/mi-personal-fijo")
    public ResponseEntity<?> guardarMiPersonalFijo(@RequestBody List<UsuarioPersonalFijo> lista, Authentication auth) {
        Usuario u = getUsuarioActual(auth);
        return ResponseEntity.ok(maestroService.guardarPersonalFijoUsuario(u.getId(), lista));
    }

    private void validarAdmin(Authentication auth) {
        Usuario u = getUsuarioActual(auth);
        if (!"admin".equalsIgnoreCase(u.getRol())) {
            throw new RuntimeException("Acceso denegado: se requiere rol Administrador");
        }
    }
}