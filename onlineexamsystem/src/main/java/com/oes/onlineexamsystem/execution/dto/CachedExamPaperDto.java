package com.oes.onlineexamsystem.execution.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CachedExamPaperDto {

    private Long examinationId;
    private int totalQuestions;

    @Builder.Default
    private List<ExamQuestionDeliveryDto> questions = new ArrayList<>();
}
