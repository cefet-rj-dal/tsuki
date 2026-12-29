package com.example.hanafuda.controllers;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.hanafuda.domain.dto.AdminOverviewDTO;
import com.example.hanafuda.domain.dto.AdminDashboardDTO;
import com.example.hanafuda.domain.dto.AiPerformanceDTO;
import com.example.hanafuda.domain.dto.MatchResponseDTO;
import com.example.hanafuda.domain.models.user.User;
import com.example.hanafuda.services.AdminAnalyticsService;

@RestController
@RequestMapping("/admin")
public class AdminController {

    private final AdminAnalyticsService adminAnalyticsService;

    public AdminController(AdminAnalyticsService adminAnalyticsService) {
        this.adminAnalyticsService = adminAnalyticsService;
    }

    private boolean isAdmin(User user) {
        return user != null && user.getRole().isAdmin();
    }

    @GetMapping("/overview")
    public ResponseEntity<AdminOverviewDTO> getOverview(@AuthenticationPrincipal User currentUser) {
        if (!isAdmin(currentUser)) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(adminAnalyticsService.getOverview());
    }

    @GetMapping("/dashboard")
    public ResponseEntity<AdminDashboardDTO> getDashboard(
            @AuthenticationPrincipal User currentUser,
            @RequestParam(defaultValue = "50") int limit) {
        if (!isAdmin(currentUser)) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(adminAnalyticsService.getDashboard(limit));
    }

    @GetMapping("/ai-performance")
    public ResponseEntity<List<AiPerformanceDTO>> getAiPerformance(@AuthenticationPrincipal User currentUser) {
        if (!isAdmin(currentUser)) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(adminAnalyticsService.getAiPerformance());
    }

    @GetMapping("/recent-matches")
    public ResponseEntity<List<MatchResponseDTO>> getRecentMatches(
            @AuthenticationPrincipal User currentUser,
            @RequestParam(defaultValue = "20") int limit) {
        if (!isAdmin(currentUser)) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(adminAnalyticsService.getRecentMatches(limit));
    }
}
