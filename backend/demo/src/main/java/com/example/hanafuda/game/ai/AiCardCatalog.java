package com.example.hanafuda.game.ai;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

public final class AiCardCatalog {

    private static final Map<String, Integer> MONTHS = Map.ofEntries(
            Map.entry("jan", 1), Map.entry("feb", 2), Map.entry("mar", 3), Map.entry("apr", 4),
            Map.entry("may", 5), Map.entry("jun", 6), Map.entry("jul", 7), Map.entry("aug", 8),
            Map.entry("sep", 9), Map.entry("oct", 10), Map.entry("nov", 11), Map.entry("dec", 12));

    private static final Map<String, String> NAMES = Map.ofEntries(
            Map.entry("jan-ko", "Janeiro - Ko"),
            Map.entry("jan-tan", "Janeiro - Tan"),
            Map.entry("jan-kasu-1", "Janeiro - Kasu 1"),
            Map.entry("jan-kasu-2", "Janeiro - Kasu 2"),
            Map.entry("feb-tane", "Fevereiro - Tane"),
            Map.entry("feb-tan", "Fevereiro - Tan"),
            Map.entry("feb-kasu-1", "Fevereiro - Kasu 1"),
            Map.entry("feb-kasu-2", "Fevereiro - Kasu 2"),
            Map.entry("mar-ko", "Marco - Ko"),
            Map.entry("mar-tan", "Marco - Tan"),
            Map.entry("mar-kasu-1", "Marco - Kasu 1"),
            Map.entry("mar-kasu-2", "Marco - Kasu 2"),
            Map.entry("apr-tane", "Abril - Tane"),
            Map.entry("apr-tan", "Abril - Tan"),
            Map.entry("apr-kasu-1", "Abril - Kasu 1"),
            Map.entry("apr-kasu-2", "Abril - Kasu 2"),
            Map.entry("may-tane", "Maio - Tane"),
            Map.entry("may-tan", "Maio - Tan"),
            Map.entry("may-kasu-1", "Maio - Kasu 1"),
            Map.entry("may-kasu-2", "Maio - Kasu 2"),
            Map.entry("jun-tane", "Junho - Tane"),
            Map.entry("jun-tan", "Junho - Tan"),
            Map.entry("jun-kasu-1", "Junho - Kasu 1"),
            Map.entry("jun-kasu-2", "Junho - Kasu 2"),
            Map.entry("jul-tane", "Julho - Tane"),
            Map.entry("jul-tan", "Julho - Tan"),
            Map.entry("jul-kasu-1", "Julho - Kasu 1"),
            Map.entry("jul-kasu-2", "Julho - Kasu 2"),
            Map.entry("aug-ko", "Agosto - Ko"),
            Map.entry("aug-tane", "Agosto - Tane"),
            Map.entry("aug-kasu-1", "Agosto - Kasu 1"),
            Map.entry("aug-kasu-2", "Agosto - Kasu 2"),
            Map.entry("sep-tane", "Setembro - Tane"),
            Map.entry("sep-tan", "Setembro - Tan"),
            Map.entry("sep-kasu-1", "Setembro - Kasu 1"),
            Map.entry("sep-kasu-2", "Setembro - Kasu 2"),
            Map.entry("oct-tane", "Outubro - Tane"),
            Map.entry("oct-tan", "Outubro - Tan"),
            Map.entry("oct-kasu-1", "Outubro - Kasu 1"),
            Map.entry("oct-kasu-2", "Outubro - Kasu 2"),
            Map.entry("nov-ko", "Novembro - Ko"),
            Map.entry("nov-tane", "Novembro - Tane"),
            Map.entry("nov-tan", "Novembro - Tan"),
            Map.entry("nov-kasu", "Novembro - Kasu"),
            Map.entry("dec-ko", "Dezembro - Ko"),
            Map.entry("dec-tane", "Dezembro - Tane"),
            Map.entry("dec-kasu-1", "Dezembro - Kasu 1"),
            Map.entry("dec-kasu-2", "Dezembro - Kasu 2"));

    private AiCardCatalog() {
    }

    public static Integer monthFromId(String id) {
        if (id == null || id.isBlank()) {
            return null;
        }

        String prefix = normalizedPrefix(id);
        return MONTHS.get(prefix);
    }

    public static String typeFromId(String id) {
        if (id == null || id.isBlank()) {
            return null;
        }

        String lower = id.toLowerCase(Locale.ROOT);
        if (lower.contains("-ko")) {
            return "hikari";
        }
        if (lower.contains("-tane")) {
            return "tane";
        }
        if (lower.contains("-tan")) {
            return "tanzaku";
        }
        if (lower.contains("-kasu")) {
            return "kasu";
        }
        return null;
    }

    public static List<String> tagsForId(String id) {
        if (id == null || id.isBlank()) {
            return List.of();
        }

        return switch (id.toLowerCase(Locale.ROOT)) {
            case "jan-ko" -> List.of("crane");
            case "jan-tan" -> List.of("red_poetry");
            case "mar-ko" -> List.of("curtain");
            case "mar-tan" -> List.of("red_poetry");
            case "jun-tane" -> List.of("butterfly");
            case "jun-tan" -> List.of("blue_tanzaku");
            case "jul-tane" -> List.of("boar");
            case "aug-ko" -> List.of("moon");
            case "sep-tane" -> List.of("sake_cup");
            case "sep-tan" -> List.of("blue_tanzaku");
            case "oct-tane" -> List.of("deer");
            case "oct-tan" -> List.of("blue_tanzaku");
            case "nov-ko" -> List.of("rain");
            case "nov-tane" -> List.of("swallow");
            case "dec-ko" -> List.of("phoenix");
            case "feb-tane" -> List.of("bird");
            default -> List.of();
        };
    }

    public static List<com.example.hanafuda.domain.dto.AiCardDTO> allCards() {
        return NAMES.keySet().stream()
                .sorted()
                .map(AiGameStateView::cardFromRaw)
                .toList();
    }

    public static Optional<String> nameForId(String id) {
        if (id == null || id.isBlank()) {
            return Optional.empty();
        }
        return Optional.ofNullable(NAMES.get(id.toLowerCase(Locale.ROOT)));
    }

    private static String normalizedPrefix(String id) {
        String lower = id.toLowerCase(Locale.ROOT);
        int dash = lower.indexOf('-');
        return dash > 0 ? lower.substring(0, dash) : lower;
    }
}
