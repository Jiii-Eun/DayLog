"use client";

import * as React from "react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { CalendarIcon, Trash2Icon, EditIcon } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardAction,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Todo, Priority, Category } from "./types";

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
 * 개별 할 일을 표시하는 카드 컴포넌트입니다.
 *
 * @param {Todo} todo - 표시할 할 일 데이터
 * @param {Function} onToggleComplete - 완료 상태 토글 핸들러
 * @param {Function} onEdit - 편집 핸들러
 * @param {Function} onDelete - 삭제 핸들러
 * @returns {JSX.Element} 할 일 카드 UI
 */
interface TodoCardProps {
  todo: Todo;
  onToggleComplete?: (id: string, completed: boolean) => void;
  onEdit?: (todo: Todo) => void;
  onDelete?: (id: string) => void;
}

const TodoCard = ({
  todo,
  onToggleComplete,
  onEdit,
  onDelete,
}: TodoCardProps) => {
  /**
   * 우선순위에 따른 배지 색상 반환
   */
  const getPriorityColor = (priority?: Priority | null): string => {
    switch (priority) {
      case "high":
        return "text-[var(--priority-high)] border-[var(--priority-high)]";
      case "medium":
        return "text-[var(--priority-medium)] border-[var(--priority-medium)]";
      case "low":
        return "text-[var(--priority-low)] border-[var(--priority-low)]";
      default:
        return "text-muted-foreground border-border";
    }
  };

  /**
   * 우선순위 한글 표시
   */
  const getPriorityLabel = (priority?: Priority | null): string => {
    switch (priority) {
      case "high":
        return "높음";
      case "medium":
        return "보통";
      case "low":
        return "낮음";
      default:
        return "없음";
    }
  };

  /**
   * 지연 상태 확인
   */
  const isDelayed = (): boolean => {
    if (!todo.due_date || todo.completed) return false;
    const dueDate = new Date(todo.due_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return dueDate < today;
  };

  /**
   * 마감일 포맷팅
   */
  const formatDueDate = (dateString?: string | null): string => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      return format(date, "yyyy년 MM월 dd일", { locale: ko });
    } catch {
      return "";
    }
  };

  const delayed = isDelayed();

  return (
    <Card
      className={cn(
        "transition-all hover:shadow-md",
        todo.completed && "opacity-60",
        delayed && !todo.completed && "border-status-delayed"
      )}
    >
      <CardHeader>
        <div className="flex items-start gap-3">
          <Checkbox
            checked={todo.completed}
            onCheckedChange={(checked) => {
              onToggleComplete?.(todo.id, checked as boolean);
            }}
            className="mt-1"
          />
          <div className="flex-1 min-w-0">
            <CardTitle
              className={cn(
                "text-base font-semibold text-left",
                todo.completed && "line-through text-muted-foreground"
              )}
            >
              {todo.title}
            </CardTitle>
            {todo.description && (
              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                {todo.description}
              </p>
            )}
          </div>
          <CardAction>
            <div className="flex items-center gap-1">
              {onEdit && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onEdit(todo)}
                  aria-label="편집"
                >
                  <EditIcon className="size-4" />
                </Button>
              )}
              {onDelete && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onDelete(todo.id)}
                  aria-label="삭제"
                  className="text-destructive hover:text-destructive hover:[&_svg]:text-white"
                >
                  <Trash2Icon className="size-4" />
                </Button>
              )}
            </div>
          </CardAction>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-center gap-2">
          {/* 우선순위 배지 */}
          {todo.priority && (
            <Badge
              variant="outline"
              className={cn("text-xs", getPriorityColor(todo.priority))}
            >
              {getPriorityLabel(todo.priority)}
            </Badge>
          )}

          {/* 카테고리 배지 */}
          {todo.category && todo.category.length > 0 && (
            <>
              {todo.category.map((cat: Category) => (
                <Badge
                  key={cat}
                  variant="secondary"
                  className={cn(
                    "text-xs max-w-full whitespace-normal wrap-break-word",
                    getCategoryColor(cat)
                  )}
                >
                  {cat}
                </Badge>
              ))}
            </>
          )}

          {/* 마감일 */}
          {todo.due_date && (
            <div
              className={cn(
                "flex items-center gap-1 text-xs text-muted-foreground",
                delayed && !todo.completed && "text-status-delayed font-medium"
              )}
            >
              <CalendarIcon className="size-3" />
              <span>{formatDueDate(todo.due_date)}</span>
              {delayed && !todo.completed && (
                <Badge
                  variant="outline"
                  className="text-status-delayed border-status-delayed text-xs ml-1"
                >
                  지연
                </Badge>
              )}
            </div>
          )}

          {/* 완료 상태 */}
          {todo.completed && (
            <Badge
              variant="outline"
              className="text-status-completed border-status-completed text-xs"
            >
              완료
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export { TodoCard };
