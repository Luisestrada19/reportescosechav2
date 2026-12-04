package com.cosecha.reportes.model;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "tareo_detalles")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder

public class TareoDetalle {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tareo_id", nullable = false)
    @JsonIgnore
    private Tareo tareo;

    @Column(nullable = false, length = 8)
    private String dni;

    @Column(length = 180)
    private String nombre;

    @Column(length = 30)
    private String estado;

    private Boolean sinContrato;

    @Column(length = 150)
    private String labor;

    @Column(length = 20)
    private String codigo;

    private Double horas;
}
