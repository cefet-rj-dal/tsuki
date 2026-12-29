# AI Strategy Preparation

This backend now treats AI opponents as pluggable strategies instead of hard-coded match logic.

## What was added

- `AiAlgorithmType`: canonical AI identifiers for the opponents.
- `AiAlgorithmTypeConverter`: keeps JPA persistence tolerant of both the new names and the legacy seed values.
- `AiMoveStrategy`: the Strategy contract each AI must implement.
- `AiStrategyRegistry`: central lookup for the active strategy implementation.
- `AiMoveContext` and `AiMoveDecision`: the data passed into a strategy and the result it returns.
- Placeholder strategy classes for:
  - `ExpectiMinimaxPlayer`
  - `GreedyPlayer`
  - `RandomPlayer`
  - `MCTSPlayer`

`MatchService` now validates that the selected opponent has a registered strategy before a match starts.

## How the flow will work

```text
MatchService
  -> loads Opponent
  -> reads opponent.algorithmType
  -> AiStrategyRegistry resolves the Strategy
  -> Strategy receives AiMoveContext
  -> Strategy returns AiMoveDecision
  -> MatchService applies the move and persists state
```

## Mini diagram

```text
            +------------------+
            |   MatchService   |
            +------------------+
                     |
                     v
            +------------------+
            | AiStrategyRegistry|
            +------------------+
                     |
      +--------------+--------------+------------------+
      |              |              |                  |
      v              v              v                  v
  RandomPlayer   GreedyPlayer   MCTSPlayer   ExpectiMinimaxPlayer
      \              |              /                  /
       \             |             /                  /
        +------------+------------+------------------+
                         |
                         v
                +-------------------+
                |   AiMoveDecision   |
                +-------------------+
```

## Next step

The external AI project can now plug in real move generation logic by replacing the placeholder `decide(...)` methods, without changing the match flow or persistence model.
