package com.oes.onlineexamsystem.execution.service;

import com.oes.onlineexamsystem.examination.entity.ExamQuestion;
import com.oes.onlineexamsystem.examination.repository.ExamQuestionRepository;
import com.oes.onlineexamsystem.execution.dto.CachedExamPaperDto;
import com.oes.onlineexamsystem.execution.dto.ExamQuestionDeliveryDto;
import com.oes.onlineexamsystem.execution.dto.QuestionOptionDeliveryDto;
import com.oes.onlineexamsystem.question.entity.Question;
import com.oes.onlineexamsystem.question.repository.QuestionOptionRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ExamPaperCacheService {

    private final ExamQuestionRepository examQuestionRepository;
    private final QuestionOptionRepository questionOptionRepository;

    public ExamPaperCacheService(ExamQuestionRepository examQuestionRepository,
                                 QuestionOptionRepository questionOptionRepository) {
        this.examQuestionRepository = examQuestionRepository;
        this.questionOptionRepository = questionOptionRepository;
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "examPaperByExamId", key = "#examinationId")
    public CachedExamPaperDto getExamPaper(Long examinationId) {
        List<ExamQuestion> examQuestions = examQuestionRepository.findByExaminationIdOrderByQuestionOrderAsc(examinationId);

        List<ExamQuestionDeliveryDto> questionDtos = examQuestions.stream()
                .map(eq -> {
                    Question q = eq.getQuestion();
                    List<QuestionOptionDeliveryDto> optionDtos = questionOptionRepository.findByQuestionIdOrderByOptionOrderAsc(q.getId()).stream()
                            .map(opt -> QuestionOptionDeliveryDto.builder()
                                    .id(opt.getId())
                                    .optionOrder(opt.getOptionOrder())
                                    .optionText(opt.getOptionText())
                                    .build())
                            .toList();

                    return ExamQuestionDeliveryDto.builder()
                            .examQuestionId(eq.getId())
                            .questionId(q.getId())
                            .questionOrder(eq.getQuestionOrder())
                            .marks(eq.getMarks())
                            .questionText(q.getQuestionText())
                            .questionType(q.getQuestionType())
                            .options(optionDtos)
                            .build();
                })
                .toList();

        return CachedExamPaperDto.builder()
                .examinationId(examinationId)
                .totalQuestions(questionDtos.size())
                .questions(questionDtos)
                .build();
    }
}
