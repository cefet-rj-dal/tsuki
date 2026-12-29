package com.example.hanafuda.game.ai.algorithm;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.example.hanafuda.domain.dto.AiCardDTO;
import com.example.hanafuda.game.ai.AiAlgorithmResult;
import com.example.hanafuda.game.ai.AiDecisionTrace;
import com.example.hanafuda.game.ai.AiDecisionTraceStep;
import com.example.hanafuda.game.ai.AiMoveCandidate;
import com.example.hanafuda.game.ai.AiMoveContext;
import com.example.hanafuda.game.ai.AiMovePlanner;
import com.example.hanafuda.game.ai.AiRandom;
import com.example.hanafuda.game.ai.AiMovePlanner.ProjectedState;

@Component
public class MctsAiAlgorithm {

    private static final int ITERATIONS = 384;
    private static final int MAX_ROLLOUT_DEPTH = 7;
    private static final double EXPLORATION = 1.45;
    private static final double ROLLOUT_DECAY = 0.72;
    private static final double EPSILON_ROLLOUT = 0.18;
    private static final int BRANCH_LIMIT = 10;

    public AiMoveCandidate choose(AiMoveContext context) {
        AiAlgorithmResult result = analyze(context);
        return result == null ? null : result.candidate();
    }

    public AiAlgorithmResult analyze(AiMoveContext context) {
        List<AiMoveCandidate> moves = orderedMoves(AiMovePlanner.legalMoves(context.gameState()));
        if (moves.isEmpty()) {
            return new AiAlgorithmResult(null, AiDecisionTrace.of(
                    "MCTS_PLAYER",
                    "Nenhuma jogada legal encontrada.",
                    Map.of("legalMoves", 0),
                    List.of()));
        }

        List<Node> roots = new ArrayList<>();
        for (AiMoveCandidate move : moves) {
            ProjectedState nextState = AiMovePlanner.applyMove(context.gameState().hand(), context.gameState().tableCards(), context.gameState().capturedCards(), move);
            roots.add(new Node(
                    null,
                    move,
                    nextState.hand(),
                    nextState.tableCards(),
                    nextState.capturedCards(),
                    move.score(),
                    Math.max(1.0, AiMovePlanner.candidatePriority(move))));
        }

        for (int i = 0; i < ITERATIONS; i++) {
            Node selected = select(roots);
            double reward = selected.pathReward + rollout(selected.hand, selected.tableCards, selected.capturedCards, 0, ROLLOUT_DECAY);
            backpropagate(selected, reward);
        }

        Node best = roots.stream()
                .max(Comparator.comparingDouble(Node::averageReward)
                        .thenComparingInt(Node::visits))
                .orElse(null);

        if (best == null || best.move == null) {
            return null;
        }

        AiMoveCandidate chosen = new AiMoveCandidate(
                best.move.playedCard(),
                best.move.takenCard(),
                (int) Math.round(best.averageReward()),
                "MCTS selected move after " + ITERATIONS + " simulations and " + best.visits + " visits");

        List<AiDecisionTraceStep> steps = roots.stream()
                .sorted(Comparator.comparingDouble(Node::averageReward).reversed())
                .limit(6)
                .map(root -> AiDecisionTraceStep.fromCandidate(
                        root == best ? "Ramo escolhido" : "Ramo explorado",
                        root.move,
                        root.visits,
                        round(root.averageReward()),
                        "UCT balanceou recompensa media e exploracao.",
                        root.children.stream()
                                .sorted(Comparator.comparingDouble(Node::averageReward).reversed())
                                .limit(3)
                                .map(child -> AiDecisionTraceStep.fromCandidate(
                                        "Sub-ramo",
                                        child.move,
                                        child.visits,
                                        round(child.averageReward()),
                                        "Continuacao simulada no rollout."))
                                .toList()))
                .toList();

        return new AiAlgorithmResult(chosen, AiDecisionTrace.of(
                "MCTS_PLAYER",
                "Executou MCTS com UCB na raiz, prior heuristico e rollouts epsilon-greedy.",
                Map.of(
                        "iterations", ITERATIONS,
                        "rolloutDepth", MAX_ROLLOUT_DEPTH,
                        "branchLimit", BRANCH_LIMIT,
                        "exploration", EXPLORATION,
                        "epsilonRollout", EPSILON_ROLLOUT,
                        "legalMoves", moves.size()),
                steps));
    }

    private Node select(List<Node> roots) {
        int totalRootVisits = roots.stream().mapToInt(Node::visits).sum();
        Node current = roots.stream()
                .max(Comparator.comparingDouble(root -> root.ucbValue(Math.max(1, totalRootVisits), EXPLORATION)))
                .orElseGet(() -> roots.get(0));
        while (current.isFullyExpanded() && !current.children.isEmpty()) {
            current = current.bestChild(EXPLORATION);
        }
        if (!current.isFullyExpanded()) {
            current = current.expand();
        }
        return current;
    }

    private double rollout(List<AiCardDTO> hand, List<AiCardDTO> tableCards, List<AiCardDTO> capturedCards, int depth, double weight) {
        if (AiMovePlanner.evaluatePosition(hand, tableCards, capturedCards) >= 5000.0) {
            return 5000.0 * weight;
        }

        if (depth >= MAX_ROLLOUT_DEPTH || hand == null || hand.isEmpty()) {
            return AiMovePlanner.evaluatePosition(hand, tableCards, capturedCards) * weight;
        }

        List<AiMoveCandidate> moves = orderedMoves(AiMovePlanner.legalMoves(hand, tableCards, capturedCards, false, true));
        if (moves.isEmpty()) {
            return AiMovePlanner.evaluatePosition(hand, tableCards, capturedCards) * weight;
        }

        AiMoveCandidate move = rolloutMove(moves);
        ProjectedState nextState = AiMovePlanner.applyMove(hand, tableCards, capturedCards, move);
        double immediate = move.score();
        return immediate * weight + rollout(nextState.hand(), nextState.tableCards(), nextState.capturedCards(), depth + 1, weight * ROLLOUT_DECAY);
    }

    private void backpropagate(Node node, double reward) {
        Node current = node;
        while (current != null) {
            current.visits++;
            current.totalReward += reward;
            current = current.parent;
        }
    }

    private AiMoveCandidate rolloutMove(List<AiMoveCandidate> moves) {
        if (AiRandom.nextDouble() > EPSILON_ROLLOUT) {
            return moves.stream()
                    .max(Comparator.comparingDouble(AiMovePlanner::candidatePriority))
                    .orElse(moves.get(0));
        }

        double total = 0.0;
        for (AiMoveCandidate move : moves) {
            total += Math.max(1.0, AiMovePlanner.rolloutBias(move));
        }

        double cursor = AiRandom.nextDouble(total);
        for (AiMoveCandidate move : moves) {
            cursor -= Math.max(1.0, AiMovePlanner.rolloutBias(move));
            if (cursor <= 0.0) {
                return move;
            }
        }

        return moves.get(moves.size() - 1);
    }

    private List<AiMoveCandidate> orderedMoves(List<AiMoveCandidate> moves) {
        return moves.stream()
                .sorted(Comparator.comparingDouble(AiMovePlanner::candidatePriority).reversed())
                .limit(BRANCH_LIMIT)
                .toList();
    }

    private double round(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    private final class Node {
        private final Node parent;
        private final AiMoveCandidate move;
        private final List<AiCardDTO> hand;
        private final List<AiCardDTO> tableCards;
        private final List<AiCardDTO> capturedCards;
        private final List<AiMoveCandidate> unexpandedMoves;
        private final List<Node> children = new ArrayList<>();
        private final double pathReward;
        private final double prior;
        private int visits;
        private double totalReward;

        private Node(Node parent, AiMoveCandidate move, List<AiCardDTO> hand, List<AiCardDTO> tableCards) {
            this(parent, move, hand, tableCards, List.of(), 0.0, 1.0);
        }

        private Node(Node parent, AiMoveCandidate move, List<AiCardDTO> hand, List<AiCardDTO> tableCards, List<AiCardDTO> capturedCards, double pathReward, double prior) {
            this.parent = parent;
            this.move = move;
            this.hand = hand == null ? List.of() : List.copyOf(hand);
            this.tableCards = tableCards == null ? List.of() : List.copyOf(tableCards);
            this.capturedCards = capturedCards == null ? List.of() : List.copyOf(capturedCards);
            this.pathReward = pathReward;
            this.prior = prior;
            this.unexpandedMoves = new ArrayList<>(orderedMoves(AiMovePlanner.legalMoves(this.hand, this.tableCards, this.capturedCards, false, true)));
        }

        private boolean isFullyExpanded() {
            return unexpandedMoves.isEmpty();
        }

        private Node expand() {
            if (unexpandedMoves.isEmpty()) {
                return this;
            }

            AiMoveCandidate nextMove = unexpandedMoves.remove(0);
            ProjectedState nextState = AiMovePlanner.applyMove(hand, tableCards, capturedCards, nextMove);
            Node child = new Node(
                    this,
                    nextMove,
                    nextState.hand(),
                    nextState.tableCards(),
                    nextState.capturedCards(),
                    pathReward + nextMove.score(),
                    Math.max(1.0, AiMovePlanner.candidatePriority(nextMove)));
            children.add(child);
            return child;
        }

        private Node bestChild(double exploration) {
            Node best = null;
            double bestValue = Double.NEGATIVE_INFINITY;

            for (Node child : children) {
                double uct = child.ucbValue(Math.max(1, visits), exploration);
                if (uct > bestValue) {
                    bestValue = uct;
                    best = child;
                }
            }

            return best == null ? children.get(0) : best;
        }

        private double averageReward() {
            return visits == 0 ? 0.0 : totalReward / visits;
        }

        private double ucbValue(int parentVisits, double exploration) {
            if (visits == 0) {
                return prior + exploration * Math.sqrt(Math.log(parentVisits + 1.0));
            }

            double exploitation = averageReward();
            double explorationValue = Math.sqrt(Math.log(parentVisits + 1.0) / visits);
            return exploitation + exploration * explorationValue + prior / (visits + 1.0);
        }

        private int visits() {
            return visits;
        }
    }
}
