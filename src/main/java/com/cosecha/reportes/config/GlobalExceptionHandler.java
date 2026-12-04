package com.cosecha.reportes.config;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<?> manejarErrorNegocio(RuntimeException ex) {
        String msg = ex.getMessage() != null ? ex.getMessage() : "Error interno en la operación";
        HttpStatus status = msg.startsWith("Acceso denegado") ? HttpStatus.FORBIDDEN : HttpStatus.BAD_REQUEST;
        return ResponseEntity.status(status).body(Map.of(
                "ok", false,
                "error", msg));
    }
}