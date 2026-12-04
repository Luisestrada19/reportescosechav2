package com.cosecha.reportes.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "maestro_catalogos", uniqueConstraints = @UniqueConstraint(columnNames = { "tipo", "valor" }))
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MaestroCatalogo {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 30)
    private String tipo; // FORMATO, DESTINO

    @Column(nullable = false, length = 80)
    private String valor;
}