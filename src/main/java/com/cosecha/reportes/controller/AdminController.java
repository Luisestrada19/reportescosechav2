package com.cosecha.reportes.controller;

import com.cosecha.reportes.model.Usuario;
import com.cosecha.reportes.repository.UsuarioRepository;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final UsuarioRepository usuarioRepo;
    private final PasswordEncoder passwordEncoder;

    private Usuario validarAdmin(Authentication auth) {
        Usuario u = usuarioRepo.findByNombre(auth.getName())
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));
        if (!"admin".equalsIgnoreCase(u.getRol())) {
            throw new RuntimeException("Acceso denegado: solo el Administrador puede gestionar usuarios.");
        }
        return u;
    }

    @GetMapping("/usuarios")
    public ResponseEntity<?> listarUsuarios(Authentication auth) {
        validarAdmin(auth);
        var lista = usuarioRepo.findAll().stream().map(u -> {
            Map<String, Object> dto = new LinkedHashMap<>();
            dto.put("id", u.getId());
            dto.put("nombre", u.getNombre());
            dto.put("rol", u.getRol());
            dto.put("zona", u.getZona() != null ? u.getZona() : "");
            dto.put("fundo", u.getFundo() != null ? u.getFundo() : "");
            dto.put("activo", u.getActivo());
            return dto;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(lista);
    }

    @PostMapping("/usuarios")
    public ResponseEntity<?> crearUsuario(@RequestBody UsuarioRequest req, Authentication auth) {
        validarAdmin(auth);
        if (req.getNombre() == null || req.getNombre().isBlank()) {
            throw new RuntimeException("El nombre del usuario es obligatorio.");
        }
        if (req.getPin() == null || !req.getPin().matches("\\d{4,8}")) {
            throw new RuntimeException("El PIN debe tener entre 4 y 8 dígitos numéricos.");
        }
        if (usuarioRepo.findByNombre(req.getNombre().trim()).isPresent()) {
            throw new RuntimeException("Ya existe un usuario con ese nombre.");
        }

        // Validar que el PIN no esté en uso por otro usuario (login por PIN único)
        boolean pinEnUso = usuarioRepo.findAll().stream()
                .anyMatch(existing -> passwordEncoder.matches(req.getPin(), existing.getPinHash()));
        if (pinEnUso) {
            throw new RuntimeException("El PIN ya está asignado a otro usuario.");
        }

        String rol = (req.getRol() != null && !req.getRol().isBlank()) ? req.getRol().toLowerCase() : "supervisor";
        Usuario nuevo = Usuario.builder()
                .nombre(req.getNombre().trim())
                .pinHash(passwordEncoder.encode(req.getPin()))
                .rol(rol)
                .zona(req.getZona() != null ? req.getZona().trim() : "")
                .fundo(req.getFundo() != null ? req.getFundo().trim() : "")
                .activo(true)
                .build();

        Usuario guardado = usuarioRepo.save(nuevo);
        return ResponseEntity.ok(Map.of(
                "ok", true,
                "id", guardado.getId(),
                "nombre", guardado.getNombre(),
                "rol", guardado.getRol()));
    }

    @PutMapping("/usuarios/{id}")
    public ResponseEntity<?> actualizarUsuario(@PathVariable Long id, @RequestBody UsuarioRequest req,
            Authentication auth) {
        validarAdmin(auth);
        Usuario u = usuarioRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado."));

        if (req.getNombre() != null && !req.getNombre().isBlank()) {
            u.setNombre(req.getNombre().trim());
        }
        if (req.getRol() != null && !req.getRol().isBlank() && !"admin".equalsIgnoreCase(u.getRol())) {
            u.setRol(req.getRol().toLowerCase());
        }
        if (req.getZona() != null) {
            u.setZona(req.getZona().trim());
        }
        if (req.getFundo() != null) {
            u.setFundo(req.getFundo().trim());
        }
        if (req.getActivo() != null && !"admin".equalsIgnoreCase(u.getRol())) {
            u.setActivo(req.getActivo());
        }
        if (req.getPin() != null && !req.getPin().isBlank()) {
            if (!req.getPin().matches("\\d{4,8}")) {
                throw new RuntimeException("El nuevo PIN debe tener entre 4 y 8 dígitos numéricos.");
            }
            boolean pinEnUso = usuarioRepo.findAll().stream()
                    .filter(other -> !other.getId().equals(id))
                    .anyMatch(other -> passwordEncoder.matches(req.getPin(), other.getPinHash()));
            if (pinEnUso) {
                throw new RuntimeException("El PIN ya está asignado a otro usuario.");
            }
            u.setPinHash(passwordEncoder.encode(req.getPin()));
        }

        usuarioRepo.save(u);
        return ResponseEntity.ok(Map.of("ok", true));
    }

    @DeleteMapping("/usuarios/{id}")
    public ResponseEntity<?> eliminarUsuario(@PathVariable Long id, Authentication auth) {
        validarAdmin(auth);
        Usuario u = usuarioRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado."));
        if ("admin".equalsIgnoreCase(u.getRol())) {
            throw new RuntimeException("No se puede eliminar al usuario Administrador.");
        }
        usuarioRepo.delete(u);
        return ResponseEntity.ok(Map.of("ok", true));
    }

    @Data
    public static class UsuarioRequest {
        private String nombre;
        private String pin;
        private String rol;
        private String zona;
        private String fundo;
        private Boolean activo;
    }
}