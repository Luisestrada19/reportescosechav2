package com.cosecha.reportes.dto;

import java.util.List;

import org.springframework.security.core.AuthenticatedPrincipal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserSessionDTO implements AuthenticatedPrincipal {
    private Long id;
    private String nombre;
    private String rol;
    private String zona;
    private List<String> zonas;
    private String fundo;
    private List<String> fundos;

    @Override
    public String getName() {
        return nombre;
    }
}