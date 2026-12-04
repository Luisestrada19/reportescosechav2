package com.cosecha.reportes.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.cosecha.reportes.model.Usuario;
import com.cosecha.reportes.repository.UsuarioRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (usuarioRepository.count() == 0) {
            Usuario admin = Usuario.builder()
                    .pinHash(passwordEncoder.encode("0104"))
                    .nombre("Administrador Maestro")
                    .rol("admin")
                    .zona("TODAS")
                    .fundo("TODOS")
                    .activo(true)
                    .build();
            usuarioRepository.save(admin);
        }
    }
}