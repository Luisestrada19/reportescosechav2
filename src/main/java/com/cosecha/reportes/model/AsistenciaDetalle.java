package com.cosecha.reportes.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "asistencia_detalles")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AsistenciaDetalle {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "asistencia_id", nullable = false)
    @JsonIgnore
    private Asistencia asistencia;

    @Column(length = 100)
    private String fundo;

    @Column(length = 30)
    private String grupo;

    @Column(length = 150)
    private String supervisor;

    private Double cosecha;
    private Double supCiclo;
    private Double supCuadrilla;
    private Double jabero;
    private Double limpieza;
    private Double riego;
    private Double otros;
}