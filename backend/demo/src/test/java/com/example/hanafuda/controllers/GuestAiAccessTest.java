package com.example.hanafuda.controllers;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.example.hanafuda.config.security.CustomUserDetailsService;
import com.example.hanafuda.config.security.SecurityConfig;
import com.example.hanafuda.config.security.TokenService;
import com.example.hanafuda.domain.repositories.UserRepository;
import com.example.hanafuda.game.ai.AiStrategyRegistry;
import com.example.hanafuda.game.ai.algorithm.RandomAiAlgorithm;
import com.example.hanafuda.game.ai.impl.RandomPlayerStrategy;
import com.example.hanafuda.services.MatchService;

@WebMvcTest({AiController.class, MatchController.class})
@Import({SecurityConfig.class, AiStrategyRegistry.class, RandomPlayerStrategy.class, RandomAiAlgorithm.class})
class GuestAiAccessTest {
    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private TokenService tokenService;

    @MockitoBean
    private CustomUserDetailsService userDetailsService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private MatchService matchService;

    @Test
    void guestCanGetAnAiMove() throws Exception {
        mvc.perform(post("/ai/decide")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                            "algorithmType": "RANDOM_PLAYER",
                            "hand": [{"id": "jan-ko", "month": 1, "type": "ko"}],
                            "tableCards": [{"id": "jan-kasu-1", "month": 1, "type": "kasu"}],
                            "turnPhase": "PLAY",
                            "captureRequired": true,
                            "drawPileSize": 24
                        }
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUCCESS"))
                .andExpect(jsonPath("$.move.cardPlayed").value("jan-ko"))
                .andExpect(jsonPath("$.move.cardTaken").value("jan-kasu-1"));
    }

    @Test
    void guestCannotStartAPersistedMatch() throws Exception {
        mvc.perform(post("/match/start"))
                .andExpect(status().isForbidden());
    }
}
