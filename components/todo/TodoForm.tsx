"use client";

import * as React from "react";
import { format } from "date-fns";
import { CalendarIcon, X, Sparkles, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { TodoFormData, Priority, Category } from "./types";

/**
 * 할 일 추가/편집을 위한 폼 컴포넌트입니다.
 *
 * @param {TodoFormData} defaultValues - 폼 기본값 (편집 모드용)
 * @param {Function} onSubmit - 폼 제출 핸들러
 * @param {Function} onCancel - 취소 핸들러
 * @param {boolean} isLoading - 로딩 상태
 * @param {string} className - 추가 CSS 클래스
 * @returns {JSX.Element} 할 일 폼 UI
 */
interface TodoFormProps {
  defaultValues?: Partial<TodoFormData>;
  onSubmit: (data: TodoFormData) => void | Promise<void>;
  onCancel?: () => void;
  isLoading?: boolean;
  className?: string;
}

const TodoForm = ({
  defaultValues,
  onSubmit,
  onCancel,
  isLoading = false,
  className,
}: TodoFormProps) => {
  const [formData, setFormData] = React.useState<TodoFormData>({
    title: defaultValues?.title || "",
    description: defaultValues?.description || "",
    due_date: defaultValues?.due_date || "",
    priority: defaultValues?.priority || undefined,
    category: defaultValues?.category || [],
  });

  // 기본 카테고리와 커스텀 카테고리 분리
  const defaultCategoryList: Category[] = React.useMemo(
    () => ["업무", "개인", "학습"],
    []
  );
  const initialCategories = defaultValues?.category || [];
  const [selectedCategories, setSelectedCategories] = React.useState<
    Category[]
  >(
    initialCategories.filter((c): c is Category =>
      defaultCategoryList.includes(c as Category)
    )
  );
  const [customCategories, setCustomCategories] = React.useState<string[]>(
    initialCategories.filter(
      (c) => !defaultCategoryList.includes(c as Category)
    )
  );
  const [customCategoryInput, setCustomCategoryInput] = React.useState("");
  const [aiInputText, setAiInputText] = React.useState("");
  const [isAiLoading, setIsAiLoading] = React.useState(false);
  const [aiInputError, setAiInputError] = React.useState<string | null>(null);
  const [touchedAiInput, setTouchedAiInput] = React.useState(false);

  /**
   * AI 입력 검증 함수
   */
  const validateAiInput = (text: string): string | null => {
    // 빈 문자열 체크
    if (!text || text.trim().length === 0) {
      return "입력 텍스트가 필요합니다.";
    }

    // 최소 길이 제한 (2자)
    if (text.trim().length < 2) {
      return "입력은 최소 2자 이상이어야 합니다.";
    }

    // 최대 길이 제한 (500자)
    if (text.length > 500) {
      return "입력은 최대 500자까지 가능합니다.";
    }

    // 이모지 체크
    const emojiRegex = /[\u{1F300}-\u{1F9FF}]/gu;
    const emojiCount = (text.match(emojiRegex) || []).length;
    if (emojiCount > 10) {
      return "이모지가 너무 많습니다. 텍스트를 중심으로 입력해주세요.";
    }

    // 의미없는 입력 감지 (예: asdf1234, test, 12345 등)
    const trimmedText = text.trim();
    // 무작위 문자/숫자 패턴 체크
    const randomPattern = /^[a-z0-9]{3,}$/i;
    // 의미있는 키워드가 있는지 체크 (동사, 명사, 날짜/시간 표현 등)
    const meaningfulKeywords = [
      "할",
      "하기",
      "하기로",
      "해야",
      "해야할",
      "해야 하는",
      "회의",
      "보고서",
      "프로젝트",
      "업무",
      "작업",
      "일",
      "오늘",
      "내일",
      "모레",
      "다음",
      "주",
      "월",
      "화",
      "수",
      "목",
      "금",
      "토",
      "일",
      "시",
      "분",
      "오전",
      "오후",
      "아침",
      "점심",
      "저녁",
      "밤",
      "중요",
      "긴급",
      "빨리",
      "꼭",
      "반드시",
    ];

    const hasMeaningfulKeyword = meaningfulKeywords.some((keyword) =>
      trimmedText.includes(keyword)
    );

    // 무작위 패턴이면서 의미있는 키워드가 없는 경우
    if (
      randomPattern.test(trimmedText) &&
      !hasMeaningfulKeyword &&
      trimmedText.length < 20
    ) {
      return "잘못된 입력입니다.";
    }

    return null;
  };

  /**
   * AI 입력 필드 blur 핸들러
   */
  const handleAiInputBlur = () => {
    setTouchedAiInput(true);
    if (aiInputText) {
      const error = validateAiInput(aiInputText);
      setAiInputError(error);
    } else {
      setAiInputError(null);
    }
  };

  /**
   * AI 기반 할 일 생성 핸들러
   */
  const handleAiGenerate = async () => {
    // 검증
    const validationError = validateAiInput(aiInputText);
    if (validationError) {
      setTouchedAiInput(true);
      setAiInputError(validationError);
      return;
    }

    setIsAiLoading(true);
    setAiInputError(null);

    try {
      const response = await fetch("/api/todos/parse", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: aiInputText.trim() }),
      });

      const result = await response.json();

      if (!response.ok) {
        // 서버 오류 메시지를 필드 오류로 표시
        const errorMessage =
          result.error || "할 일을 생성하는 중 오류가 발생했습니다.";
        setTouchedAiInput(true);
        setAiInputError(errorMessage);
        setIsAiLoading(false);
        return;
      }

      if (!result.success || !result.data) {
        throw new Error("응답 데이터가 올바르지 않습니다.");
      }

      const parsedData = result.data;

      // 날짜와 시간을 datetime-local 형식으로 변환
      let dueDateValue = "";
      if (parsedData.due_date && parsedData.due_time) {
        const dateTime = `${parsedData.due_date}T${parsedData.due_time}`;
        try {
          const date = new Date(dateTime);
          if (!isNaN(date.getTime())) {
            dueDateValue = format(date, "yyyy-MM-dd'T'HH:mm");
          }
        } catch {
          // 날짜 파싱 실패 시 무시
        }
      }

      // 폼 데이터 업데이트
      const updatedCategories: Category[] = [];
      if (parsedData.category) {
        // 카테고리가 기본 카테고리 목록에 있는지 확인
        if (defaultCategoryList.includes(parsedData.category as Category)) {
          updatedCategories.push(parsedData.category as Category);
        } else {
          // 커스텀 카테고리로 추가
          setCustomCategories([parsedData.category]);
        }
      }

      setFormData({
        title: parsedData.title || "",
        description: parsedData.description || "",
        due_date: dueDateValue || undefined,
        priority: parsedData.priority || undefined,
        category: updatedCategories.length > 0 ? updatedCategories : undefined,
      });

      setSelectedCategories(updatedCategories);
      setAiInputText(""); // 입력 필드 초기화
      toast.success("AI가 할 일을 생성했습니다!");
    } catch (error) {
      console.error("AI 할 일 생성 오류:", error);
      const errorMessage =
        error instanceof Error
          ? error.message
          : "할 일을 생성하는 중 오류가 발생했습니다.";
      toast.error(errorMessage);
    } finally {
      setIsAiLoading(false);
    }
  };

  /**
   * defaultValues 변경 시 폼 데이터 업데이트
   */
  React.useEffect(() => {
    if (defaultValues) {
      setFormData({
        title: defaultValues.title || "",
        description: defaultValues.description || "",
        due_date: defaultValues.due_date || "",
        priority: defaultValues.priority || undefined,
        category: defaultValues.category || [],
      });
      const categories = defaultValues.category || [];
      setSelectedCategories(
        categories.filter((c): c is Category =>
          defaultCategoryList.includes(c as Category)
        )
      );
      setCustomCategories(
        categories.filter((c) => !defaultCategoryList.includes(c as Category))
      );
    } else {
      // 초기화
      setFormData({
        title: "",
        description: "",
        due_date: "",
        priority: undefined,
        category: [],
      });
      setSelectedCategories([]);
      setCustomCategories([]);
    }
  }, [defaultValues, defaultCategoryList]);

  /**
   * 폼 제출 핸들러
   */
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      return;
    }
    const allCategories = [
      ...selectedCategories,
      ...customCategories,
    ] as Category[];

    onSubmit({
      ...formData,
      category: allCategories.length > 0 ? allCategories : undefined,
    });
  };

  /**
   * 입력 필드 변경 핸들러
   */
  const handleChange = (
    field: keyof TodoFormData,
    value: string | Priority | undefined
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  /**
   * 카테고리 토글 핸들러
   */
  const toggleCategory = (category: Category) => {
    if (category === "기타") {
      // 기타는 토글하지 않고 커스텀 입력 활성화
      return;
    }
    setSelectedCategories((prev) => {
      if (prev.includes(category)) {
        return prev.filter((c) => c !== category);
      }
      return [...prev, category];
    });
  };

  /**
   * 커스텀 카테고리 추가 핸들러
   */
  const handleAddCustomCategory = () => {
    if (
      customCategoryInput.trim() &&
      !customCategories.includes(customCategoryInput.trim())
    ) {
      setCustomCategories([...customCategories, customCategoryInput.trim()]);
      setCustomCategoryInput("");
    }
  };

  /**
   * 커스텀 카테고리 삭제 핸들러
   */
  const handleRemoveCustomCategory = (category: string) => {
    setCustomCategories(customCategories.filter((c) => c !== category));
  };

  /**
   * 카테고리 이름을 기반으로 일관된 색상 생성
   */
  const getCategoryColor = (category: string) => {
    // 카테고리 이름의 해시값을 기반으로 색상 인덱스 생성
    let hash = 0;
    for (let i = 0; i < category.length; i++) {
      hash = category.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % 8;

    // 미리 정의된 색상 팔레트
    const colors = [
      "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800",
      "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800",
      "bg-pink-100 text-pink-800 border-pink-200 dark:bg-pink-900/30 dark:text-pink-300 dark:border-pink-800",
      "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800",
      "bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-900/30 dark:text-teal-300 dark:border-teal-800",
      "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800",
      "bg-cyan-100 text-cyan-800 border-cyan-200 dark:bg-cyan-900/30 dark:text-cyan-300 dark:border-cyan-800",
      "bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800",
    ];

    return colors[index];
  };

  /**
   * 마감일 포맷팅 (datetime-local input용)
   */
  const formatDateForInput = (dateString?: string): string => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      return format(date, "yyyy-MM-dd'T'HH:mm");
    } catch {
      return "";
    }
  };

  const categories: Category[] = ["업무", "개인", "학습"];

  return (
    <form onSubmit={handleSubmit} className={cn("space-y-6", className)}>
      <FieldGroup>
        {/* AI 기반 할 일 생성 */}
        <Field
          orientation="vertical"
          data-invalid={aiInputError ? "true" : "false"}
        >
          <FieldLabel>
            AI로 할 일 생성{" "}
            <span className="text-xs text-muted-foreground">(선택사항)</span>
          </FieldLabel>
          <FieldContent>
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  value={aiInputText}
                  onChange={(e) => {
                    setAiInputText(e.target.value);
                    // 사용자가 입력하면 오류 초기화
                    if (aiInputError) {
                      setAiInputError(null);
                    }
                  }}
                  onBlur={handleAiInputBlur}
                  placeholder="예: 내일 오후 3시까지 중요한 팀 회의 준비하기"
                  disabled={isLoading || isAiLoading}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleAiGenerate();
                    }
                  }}
                  className="flex-1"
                  aria-label="AI 할 일 생성 입력"
                  aria-invalid={aiInputError ? "true" : "false"}
                />
                <Button
                  type="button"
                  onClick={handleAiGenerate}
                  disabled={
                    isLoading ||
                    isAiLoading ||
                    !aiInputText.trim() ||
                    !!aiInputError
                  }
                  className="bg-ai-primary text-white hover:bg-ai-primary/90"
                >
                  {isAiLoading ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" />
                      생성 중...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 size-4" />
                      생성
                    </>
                  )}
                </Button>
              </div>
              {touchedAiInput && aiInputError && (
                <FieldError className="text-xs text-destructive mt-1">
                  {aiInputError}
                </FieldError>
              )}
              {!aiInputError && (
                <p className="text-xs text-muted-foreground">
                  자연어로 할 일을 입력하면 자동으로 제목, 날짜, 시간, 우선순위,
                  카테고리를 추출합니다.
                </p>
              )}
            </div>
          </FieldContent>
        </Field>

        {/* 제목 필드 */}
        <Field orientation="vertical">
          <FieldLabel>
            제목 <span className="text-destructive">*</span>
          </FieldLabel>
          <FieldContent>
            <Input
              value={formData.title}
              onChange={(e) => handleChange("title", e.target.value)}
              placeholder="할 일 제목을 입력하세요"
              required
              disabled={isLoading || isAiLoading}
              aria-label="할 일 제목"
            />
          </FieldContent>
        </Field>

        {/* 설명 필드 */}
        <Field orientation="vertical">
          <FieldLabel>내용</FieldLabel>
          <FieldContent>
            <Textarea
              value={formData.description || ""}
              onChange={(e) => {
                if (e.target.value.length <= 500) {
                  handleChange("description", e.target.value);
                }
              }}
              placeholder="할 일에 대한 자세한 내용을 입력하세요 (선택사항)"
              rows={4}
              disabled={isLoading || isAiLoading}
              aria-label="할 일 내용"
              maxLength={500}
              className="resize-none"
            />
            <div className="mt-1 text-right text-xs text-muted-foreground">
              {formData.description?.length || 0} / 500
            </div>
          </FieldContent>
        </Field>

        {/* 마감일 필드 */}
        <Field orientation="vertical">
          <FieldLabel>마감일</FieldLabel>
          <FieldContent>
            <div className="relative">
              <Input
                type="datetime-local"
                value={formatDateForInput(formData.due_date)}
                onChange={(e) =>
                  handleChange("due_date", e.target.value || undefined)
                }
                disabled={isLoading || isAiLoading}
                className="pr-10"
                aria-label="마감일"
                id="due-date-input"
              />
              <button
                type="button"
                onClick={() => {
                  const input = document.getElementById(
                    "due-date-input"
                  ) as HTMLInputElement | null;
                  if (input && !isLoading && !isAiLoading && input.showPicker) {
                    input.showPicker();
                  }
                }}
                disabled={isLoading || isAiLoading}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                aria-label="달력 열기"
              >
                <CalendarIcon className="size-4 text-muted-foreground" />
              </button>
            </div>
          </FieldContent>
        </Field>

        {/* 우선순위 필드 */}
        <Field orientation="vertical">
          <FieldLabel>우선순위</FieldLabel>
          <FieldContent>
            <Select
              value={formData.priority || ""}
              onValueChange={(value) =>
                handleChange(
                  "priority",
                  value ? (value as Priority) : undefined
                )
              }
              disabled={isLoading || isAiLoading}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="우선순위를 선택하세요 (선택사항)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="high">높음</SelectItem>
                <SelectItem value="medium">보통</SelectItem>
                <SelectItem value="low">낮음</SelectItem>
              </SelectContent>
            </Select>
          </FieldContent>
        </Field>

        {/* 카테고리 필드 */}
        <Field orientation="vertical">
          <FieldLabel>카테고리</FieldLabel>
          <FieldContent>
            <div className="space-y-3">
              {/* 기본 카테고리 */}
              <div className="flex flex-wrap gap-2">
                {categories
                  .filter((c) => c !== "기타")
                  .map((category) => (
                    <button
                      key={category}
                      type="button"
                      onClick={() => toggleCategory(category)}
                      disabled={isLoading || isAiLoading}
                      className={cn(
                        "inline-flex items-center justify-center rounded-md border px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer",
                        selectedCategories.includes(category)
                          ? "bg-ai-primary text-white border-ai-primary"
                          : "bg-white dark:bg-card text-foreground border-border hover:bg-accent hover:text-white"
                      )}
                    >
                      {category}
                    </button>
                  ))}
              </div>

              {/* 기타 카테고리 입력 */}
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Input
                    type="text"
                    placeholder="추가 카테고리 입력"
                    value={customCategoryInput}
                    onChange={(e) => {
                      if (e.target.value.length <= 30) {
                        setCustomCategoryInput(e.target.value);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddCustomCategory();
                      }
                    }}
                    disabled={isLoading || isAiLoading}
                    className="flex-1"
                    maxLength={30}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddCustomCategory}
                    disabled={
                      isLoading || isAiLoading || !customCategoryInput.trim()
                    }
                    className="bg-white dark:bg-card"
                  >
                    추가
                  </Button>
                </div>

                {/* 커스텀 카테고리 뱃지 */}
                {customCategories.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {customCategories.map((category) => (
                      <Badge
                        key={category}
                        variant="secondary"
                        className={cn(
                          "gap-1 pr-1 py-1.5 min-h-[34px] max-w-full whitespace-normal wrap-break-word",
                          getCategoryColor(category)
                        )}
                      >
                        <span className="wrap-break-word">{category}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomCategory(category)}
                          disabled={isLoading || isAiLoading}
                          className="ml-1 shrink-0 rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                          aria-label={`${category} 삭제`}
                        >
                          <X className="size-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </FieldContent>
        </Field>
      </FieldGroup>

      {/* 버튼 영역 */}
      <div className="flex items-center justify-end gap-3 pt-4">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isLoading || isAiLoading}
            className="bg-white dark:bg-card"
          >
            취소
          </Button>
        )}
        <Button
          type="submit"
          disabled={isLoading || isAiLoading || !formData.title.trim()}
        >
          {isLoading ? "처리 중..." : defaultValues ? "수정" : "추가"}
        </Button>
      </div>
    </form>
  );
};

export { TodoForm };
