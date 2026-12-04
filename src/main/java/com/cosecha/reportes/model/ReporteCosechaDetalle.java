package com.cosecha.reportes.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "reporte_cosecha_detalles")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReporteCosechaDetalle {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reporte_id", nullable = false)
    @JsonIgnore
    private ReporteCosecha reporte;

    @Column(length = 100)
    private String fundo;

    @Column(length = 30)
    private String modulo;

    @Column(length = 80)
    private String variedad;

    @Column(length = 30)
    private String ciclo;

    @Column(length = 60)
    private String formato;

    @Column(length = 60)
    private String destino;

    private Double frecuencia;
    private Double ha;
    private Double kgHa;
    private Double jornales;
    private Double kilos;
    private Double prom;
    private Double jnHa;

    @Column(length = 10)
    private String hraInicio;

    @Column(length = 10)
    private String hraFin;

    private Double hraNet;

    @Column(length = 120)
    private String responsable;
}