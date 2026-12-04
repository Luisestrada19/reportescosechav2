package com.cosecha.reportes.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "almuerzos_diarios")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AlmuerzoDiario {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private LocalDate fecha;

    @Column(name = "usuario_id", nullable = false)
    private Long usuarioId;

    @Column(length = 30)
    private String grupo;

    @Column(length = 150)
    private String supervisor;

    private Double almuerzos;
    private Double comedor;
}