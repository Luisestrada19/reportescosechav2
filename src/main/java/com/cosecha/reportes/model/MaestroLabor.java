package com.cosecha.reportes.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "maestro_labores")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder

public class MaestroLabor {
    @Id
    @Column(name = "código", length = 20)
    private String codigo;

    @Column(nullable = false, length = 150)
    private String nombre;

}
