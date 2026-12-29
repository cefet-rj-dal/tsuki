package com.example.hanafuda.services.simulation;

import com.example.hanafuda.game.ai.AiStrategyRegistry;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class AiSimulationScoringTest {

    private final AiSimulationService service = new AiSimulationService(new AiStrategyRegistry(List.of()), null, null, null);

    @Test
    void scoresCosanAndAcatanAccordingToHanafudaRules() {
        // Cosan: jan-tan (10) + feb-tan (10) + mar-tan (10) + 150 = 180
        assertEquals(180, service.computeScore(List.of("jan-tan", "feb-tan", "mar-tan")));
        // Acatan: apr-tan (10) + may-tan (10) + jul-tan (10) + 100 = 130
        assertEquals(130, service.computeScore(List.of("apr-tan", "may-tan", "jul-tan")));
    }

    @Test
    void scoresFebTaneAsFiftyPointsAndOnlySevenScoringFamilies() {
        // feb-tane = 50 pts
        assertEquals(50, service.computeScore(List.of("feb-tane")));
        // Matsu (Jan) completa: 50 + 10 + 0 + 0 + 50 (bônus família) = 110
        assertEquals(110, service.computeScore(List.of("jan-ko", "jan-tan", "jan-kasu-1", "jan-kasu-2")));
        // Maio (Ayame/Shoubu) completa NÃO ganha bônus de 50: 10 + 10 + 0 + 0 = 20
        assertEquals(20, service.computeScore(List.of("may-tane", "may-tan", "may-kasu-1", "may-kasu-2")));
        // Junho (Botan) completa NÃO ganha bônus de 50: 10 + 10 + 0 + 0 = 20
        assertEquals(20, service.computeScore(List.of("jun-tane", "jun-tan", "jun-kasu-1", "jun-kasu-2")));
        // Julho (Hagi) completa NÃO ganha bônus de 50: 10 + 10 + 0 + 0 = 20
        assertEquals(20, service.computeScore(List.of("jul-tane", "jul-tan", "jul-kasu-1", "jul-kasu-2")));
        // Setembro (Kiku) completa NÃO ganha bônus de 50: 10 + 10 + 0 + 0 = 20
        assertEquals(20, service.computeScore(List.of("sep-tane", "sep-tan", "sep-kasu-1", "sep-kasu-2")));
        // Nizoro (Novembro) completa: 50 + 10 + 10 + 0 + 200 = 270
        assertEquals(270, service.computeScore(List.of("nov-ko", "nov-tane", "nov-tan", "nov-kasu")));
    }

    @Test
    void scoresTepoAsHundredPointsAccumulatingWithHanamiAndTsukimi() {
        // mar-ko (50) + aug-ko (50) + sep-tane (10) = 110
        // Tepo (100) + Hanami (100) + Tsukimi (100) = 300 -> Total 410
        assertEquals(410, service.computeScore(List.of("mar-ko", "aug-ko", "sep-tane")));
    }
}
