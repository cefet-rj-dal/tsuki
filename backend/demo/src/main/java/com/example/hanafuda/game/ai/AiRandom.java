package com.example.hanafuda.game.ai;

import java.util.Random;
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.Supplier;

/**
 * Provides deterministic random choices while a simulation is running, while
 * preserving thread-local randomness for interactive matches.
 */
public final class AiRandom {

    private static final ThreadLocal<Random> SIMULATION_RANDOM = new ThreadLocal<>();

    private AiRandom() {
    }

    public static Random current() {
        Random random = SIMULATION_RANDOM.get();
        return random == null ? ThreadLocalRandom.current() : random;
    }

    public static int nextInt(int bound) {
        Random random = SIMULATION_RANDOM.get();
        return random == null ? ThreadLocalRandom.current().nextInt(bound) : random.nextInt(bound);
    }

    public static double nextDouble() {
        Random random = SIMULATION_RANDOM.get();
        return random == null ? ThreadLocalRandom.current().nextDouble() : random.nextDouble();
    }

    public static double nextDouble(double bound) {
        return nextDouble() * bound;
    }

    public static <T> T withSeed(long seed, Supplier<T> action) {
        Random previous = SIMULATION_RANDOM.get();
        SIMULATION_RANDOM.set(new Random(seed));
        try {
            return action.get();
        } finally {
            if (previous == null) {
                SIMULATION_RANDOM.remove();
            } else {
                SIMULATION_RANDOM.set(previous);
            }
        }
    }
}
