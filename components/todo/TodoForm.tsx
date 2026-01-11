"use client";

import * as React from "react";
import { format } from "date-fns";
import { CalendarIcon, X } from "lucide-react";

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
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { cn } from "@/lib/utils";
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
              disabled={isLoading}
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
              disabled={isLoading}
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
                disabled={isLoading}
                className="pr-10"
                aria-label="마감일"
              />
              <CalendarIcon className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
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
              disabled={isLoading}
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
                      disabled={isLoading}
                      className={cn(
                        "inline-flex items-center justify-center rounded-md border px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer",
                        selectedCategories.includes(category)
                          ? "bg-ai-primary text-white border-ai-primary"
                          : "bg-transparent text-foreground border-border hover:bg-accent hover:text-white"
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
                    placeholder="커스텀 카테고리 입력"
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
                    disabled={isLoading}
                    className="flex-1"
                    maxLength={30}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddCustomCategory}
                    disabled={isLoading || !customCategoryInput.trim()}
                    className="bg-white dark:bg-card text-foreground"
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
                          disabled={isLoading}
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
            disabled={isLoading}
            className="bg-white dark:bg-card"
          >
            취소
          </Button>
        )}
        <Button type="submit" disabled={isLoading || !formData.title.trim()}>
          {isLoading ? "처리 중..." : defaultValues ? "수정" : "추가"}
        </Button>
      </div>
    </form>
  );
};

export { TodoForm };
