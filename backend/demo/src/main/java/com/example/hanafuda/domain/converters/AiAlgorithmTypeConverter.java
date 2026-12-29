package com.example.hanafuda.domain.converters;

import com.example.hanafuda.domain.enums.AiAlgorithmType;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = false)
public class AiAlgorithmTypeConverter implements AttributeConverter<AiAlgorithmType, String> {

    @Override
    public String convertToDatabaseColumn(AiAlgorithmType attribute) {
        return attribute == null ? null : attribute.getPersistentValue();
    }

    @Override
    public AiAlgorithmType convertToEntityAttribute(String dbData) {
        return dbData == null ? null : AiAlgorithmType.fromValue(dbData);
    }
}
