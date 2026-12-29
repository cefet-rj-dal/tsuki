package com.example.hanafuda.domain.dto;

import java.util.List;

public record AiCardDTO(
        String id,
        String name,
        Integer month,
        String type,
        List<String> tags
) {
    public boolean hasTag(String tag) {
        return tags != null && tag != null && tags.contains(tag);
    }
}
