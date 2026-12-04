package com.cosecha.reportes.service;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.cosecha.reportes.dto.UserSessionDTO;
import com.cosecha.reportes.model.Usuario;
import com.cosecha.reportes.repository.UsuarioRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    public Optional<Usuario> validarPin(String rawPin) {
        if (rawPin == null || rawPin.trim().length() < 4) {
            return Optional.empty();
        }
        String cleanPin = rawPin.trim();
        return usuarioRepository.findByActivoTrue().stream()
                .filter(u -> passwordEncoder.matches(cleanPin, u.getPinHash()))
                .findFirst();
    }

    public UserSessionDTO toSessionDTO(Usuario u) {
        return UserSessionDTO.builder()
                .id(u.getId())
                .nombre(u.getNombre())
                .rol(u.getRol())
                .zona(u.getZona())
                .zonas(parseList(u.getZona()))
                .fundo(u.getFundo())
                .fundos(parseList(u.getFundo()))
                .build();
    }

    private List<String> parseList(String raw) {
        if (raw == null || raw.isBlank())
            return Collections.emptyList();
        return Arrays.stream(raw.split("[,;|]+"))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }
}