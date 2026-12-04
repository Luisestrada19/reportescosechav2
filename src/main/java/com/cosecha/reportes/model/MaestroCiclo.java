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
@Table(name = "maestro_ciclos")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder

public class MaestroCiclo {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 80)
    private String zona;

    @Column(nullable = false, length = 100)
    private String fundo;

    @Column(nullable = false, length = 30)
    private String modulo;

    @Column(nullable = false, length = 80)
    private String variedad;

    private Double area;

    @Column(nullable = false, length = 30)
    private String ciclo;
}
