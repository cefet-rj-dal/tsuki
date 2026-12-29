package com.example.hanafuda.domain.models.score;

import java.util.UUID;

import com.example.hanafuda.domain.models.user.User;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "scores")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class Score {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "score_id")
    private UUID scoreId;

    @OneToOne(fetch = FetchType.EAGER, cascade = CascadeType.PERSIST)
    // @MapsId 
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "score", nullable = false)
    private Integer score = 0;


    @Version
    private Integer version = 0;

    // Constructor sem version
    public Score(User user, Integer score) {
        this.user = user;
        this.score = score;

    }

    public Score(User user) {
        this.user = user;
    }

}
