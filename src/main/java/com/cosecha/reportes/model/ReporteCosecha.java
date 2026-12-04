package com.cosecha.reportes.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "reportes_cosecha", uniqueConstraints = @UniqueConstraint(columnNames = { "tipo", "fecha",
        "usuario_id" }))
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReporteCosecha {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 30)
    private String tipo; // ajuste, proyeccion, kg_final

    @Column(nullable = false)
    private LocalDate fecha;

    @Column(name = "usuario_id", nullable = false)
    private Long usuarioId;

    @Column(length = 120)
    private String usuarioNombre;

    @Column(length = 250)
    private String zona;

    @Column(length = 500)
    private String fundo;

    @Builder.Default
    private LocalDateTime actualizadoEn = LocalDateTime.now();

    @OneToMany(mappedBy = "reporte", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Builder.Default
    private List<ReporteCosechaDetalle> filas = new ArrayList<>();
}