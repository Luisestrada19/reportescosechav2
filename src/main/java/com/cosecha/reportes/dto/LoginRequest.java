package com.cosecha.reportes.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class LoginRequest {
    @NotBlank(message = "El PIN es obligatorio")
    private String pin;
}