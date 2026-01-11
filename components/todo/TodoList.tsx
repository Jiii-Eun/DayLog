"use client";

import * as React from "react";
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty";
import { TodoCard } from "./TodoCard";
import type { Todo } from "./types";

/**
 * 할 일 목록을 표시하는 컴포넌트입니다.
 *
 * @param {Todo[]} todos - 표시할 할 일 목록
 * @param {Function} onToggleComplete - 완료 상태 토글 핸들러
 * @param {Function} onEdit - 편집 핸들러
 * @param {Function} onDelete - 삭제 핸들러
 * @param {string} className - 추가 CSS 클래스
 * @returns {JSX.Element} 할 일 목록 UI
 */
interface TodoListProps {
  todos: Todo[];
  onToggleComplete?: (id: string, completed: boolean) => void;
  onEdit?: (todo: Todo) => void;
  onDelete?: (id: string) => void;
  className?: string;
}

const TodoList = ({
  todos,
  onToggleComplete,
  onEdit,
  onDelete,
  className,
}: TodoListProps) => {
  /**
   * 빈 상태 UI 표시
   */
  if (todos.length === 0) {
    return (
      <Empty className={className}>
        <EmptyHeader>
          <EmptyTitle>할 일이 없습니다</EmptyTitle>
          <EmptyDescription>새로운 할 일을 추가해보세요.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className={className}>
      <div className="space-y-4">
        {todos.map((todo) => (
          <TodoCard
            key={todo.id}
            todo={todo}
            onToggleComplete={onToggleComplete}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>
    </div>
  );
};

export { TodoList };
