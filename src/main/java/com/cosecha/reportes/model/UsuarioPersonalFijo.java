package com.cosecha.reportes.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "usuario_personal_fijo")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder

public class UsuarioPersonalFijo {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long usuarioId;

    @Column(nullable = false, length = 8)
    private String dni;

    @Column(nullable = false, length = 180)
    private String nombre;

    @Column(nullable = false, length = 150)
    private String labor;

    @Column(nullable = false, length = 20)
    private String codigo;

    @Column(nullable = false)
    private Double horas;
}
