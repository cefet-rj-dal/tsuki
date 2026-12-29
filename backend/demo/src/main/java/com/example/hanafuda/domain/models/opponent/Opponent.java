package com.example.hanafuda.domain.models.opponent;

import com.example.hanafuda.domain.enums.AiAlgorithmType;
import com.example.hanafuda.domain.converters.AiAlgorithmTypeConverter;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "opponents")
public class Opponent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) // inteiro autoincremento
    @Column(name = "opponent_id")
    private Integer id;

    @Column(name = "name", nullable = false, unique = true)
    private String name;

    @Convert(converter = AiAlgorithmTypeConverter.class)
    @Column(name = "algorithm_type", nullable = false)
    private AiAlgorithmType algorithmType;


}
