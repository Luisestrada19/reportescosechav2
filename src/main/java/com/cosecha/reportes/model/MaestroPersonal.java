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
@Table(name = "maestro_personal")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MaestroPersonal {
    @Id
    @Column(length = 8)
    private String dni;

    @Column(nullable = false, length = 180)
    private String nombre;

    @Column(nullable = false, length = 30)
    private String estado;
}
