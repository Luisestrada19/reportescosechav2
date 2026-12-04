package com.cosecha.reportes.model;

import jakarta.persistence.*;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "maestro_zonas_fundos", uniqueConstraints = @UniqueConstraint(columnNames = { "zona", "fundo" }))
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MaestroZonaFundo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long Id;

    @Column(nullable = false, length = 80)
    private String zona;

    @Column(nullable = false, length = 100)
    private String fundo;
}