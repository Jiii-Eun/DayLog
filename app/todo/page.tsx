"use client";

import * as React from "react";
import Link from "next/link";
import { Sparkles, Search, LogOut, User, SortAsc, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TodoForm, TodoList } from "@/components/todo";
import type { Todo, Priority, Category } from "@/components/todo/types";

/**
 * 메인 할 일 관리 페이지 컴포넌트입니다.
 * 할 일 목록 표시, 검색, 필터, 정렬 기능을 제공합니다.
 *
 * @returns {JSX.Element} 메인 할 일 관리 페이지 UI
 */
const TodoPage = () => {
  // Mock 데이터 (함수형 초기값으로 렌더링 중 Date 호출 방지)
  const [todos, setTodos] = React.useState<Todo[]>(() => {
    const now = Date.now();
    return [
      {
        id: "1",
        user_id: "user-1",
        title: "프로젝트 기획서 작성",
        description: "다음 주까지 완료해야 하는 프로젝트 기획서",
        created_date: new Date(now).toISOString(),
        due_date: new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString(),
        priority: "high",
        category: ["업무"],
        completed: false,
      },
      {
        id: "2",
        user_id: "user-1",
        title: "운동하기",
        description: "저녁에 헬스장 가기",
        created_date: new Date(now).toISOString(),
        due_date: new Date(now).toISOString(),
        priority: "medium",
        category: ["개인"],
        completed: false,
      },
      {
        id: "3",
        user_id: "user-1",
        title: "React 학습",
        description: "Next.js 16 App Router 공부",
        created_date: new Date(now).toISOString(),
        due_date: null,
        priority: "low",
        category: ["학습"],
        completed: true,
      },
    ];
  });

  // 검색, 필터, 정렬 상태
  const [searchQuery, setSearchQuery] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [priorityFilter, setPriorityFilter] = React.useState<Priority | "all">(
    "all"
  );
  const [statusFilter, setStatusFilter] = React.useState<
    "all" | "completed" | "pending" | "delayed"
  >("all");
  const [sortBy, setSortBy] = React.useState<
    "created_date" | "due_date" | "priority"
  >("created_date");
  const [editingTodo, setEditingTodo] = React.useState<Todo | null>(null);
  const [isFormOpen, setIsFormOpen] = React.useState(false);

  /**
   * 검색어 Debounce 처리 (300ms)
   */
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  /**
   * 할 일 필터링 및 정렬
   */
  const filteredAndSortedTodos = React.useMemo(() => {
    let filtered = [...todos];

    // 검색 필터
    if (debouncedSearch) {
      filtered = filtered.filter(
        (todo) =>
          todo.title.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
          todo.description
            ?.toLowerCase()
            .includes(debouncedSearch.toLowerCase())
      );
    }

    // 우선순위 필터
    if (priorityFilter !== "all") {
      filtered = filtered.filter((todo) => todo.priority === priorityFilter);
    }

    // 상태 필터
    if (statusFilter !== "all") {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      filtered = filtered.filter((todo) => {
        if (statusFilter === "completed") {
          return todo.completed;
        }
        if (statusFilter === "pending") {
          return (
            !todo.completed &&
            (!todo.due_date || new Date(todo.due_date) >= today)
          );
        }
        if (statusFilter === "delayed") {
          return (
            !todo.completed && todo.due_date && new Date(todo.due_date) < today
          );
        }
        return true;
      });
    }

    // 정렬
    filtered.sort((a, b) => {
      if (sortBy === "priority") {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        const aPriority = priorityOrder[a.priority || "low"];
        const bPriority = priorityOrder[b.priority || "low"];
        return bPriority - aPriority;
      }
      if (sortBy === "due_date") {
        if (!a.due_date && !b.due_date) return 0;
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
      }
      // created_date (기본값)
      return (
        new Date(b.created_date).getTime() - new Date(a.created_date).getTime()
      );
    });

    return filtered;
  }, [todos, debouncedSearch, priorityFilter, statusFilter, sortBy]);

  /**
   * 할 일 통계 계산
   */
  const todoStats = React.useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const total = todos.length;
    const completed = todos.filter((todo) => todo.completed).length;
    const pending = todos.filter(
      (todo) =>
        !todo.completed && (!todo.due_date || new Date(todo.due_date) >= today)
    ).length;
    const delayed = todos.filter(
      (todo) =>
        !todo.completed && todo.due_date && new Date(todo.due_date) < today
    ).length;

    return { total, completed, pending, delayed };
  }, [todos]);

  /**
   * 할 일 추가 핸들러
   */
  const handleAddTodo = async (data: {
    title: string;
    description?: string;
    due_date?: string;
    priority?: Priority;
    category?: Category[];
  }) => {
    // TODO: Supabase에 할 일 추가
    const newTodo: Todo = {
      id: Date.now().toString(),
      user_id: "user-1",
      title: data.title,
      description: data.description || null,
      created_date: new Date().toISOString(),
      due_date: data.due_date || null,
      priority: data.priority || null,
      category: data.category || null,
      completed: false,
    };
    setTodos([...todos, newTodo]);
    setIsFormOpen(false);
  };

  /**
   * 할 일 수정 핸들러
   */
  const handleEditTodo = async (data: {
    title: string;
    description?: string;
    due_date?: string;
    priority?: Priority;
    category?: Category[];
  }) => {
    if (!editingTodo) return;

    // TODO: Supabase에 할 일 수정
    setTodos(
      todos.map((todo) =>
        todo.id === editingTodo.id
          ? {
              ...todo,
              ...data,
            }
          : todo
      )
    );
    setEditingTodo(null);
    setIsFormOpen(false);
  };

  /**
   * 할 일 삭제 핸들러
   */
  const handleDeleteTodo = async (id: string) => {
    // TODO: Supabase에서 할 일 삭제
    setTodos(todos.filter((todo) => todo.id !== id));
  };

  /**
   * 완료 상태 토글 핸들러
   */
  const handleToggleComplete = async (id: string, completed: boolean) => {
    // TODO: Supabase에서 완료 상태 업데이트
    setTodos(
      todos.map((todo) => (todo.id === id ? { ...todo, completed } : todo))
    );
  };

  /**
   * 편집 시작 핸들러
   */
  const handleStartEdit = (todo: Todo) => {
    setEditingTodo(todo);
    setIsFormOpen(true);
  };

  /**
   * 폼 취소 핸들러
   */
  const handleCancelForm = () => {
    setEditingTodo(null);
    setIsFormOpen(false);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* 헤더 */}
      <header className="sticky top-0 z-50 border-b bg-card shadow-sm">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 cursor-pointer">
            <div className="flex items-center justify-center size-10 rounded-lg bg-ai-primary text-white">
              <Sparkles className="size-5" />
            </div>
            <span className="text-xl font-bold">DayLog</span>
          </Link>

          <div className="flex items-center gap-4">
            {/* 사용자 정보 */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="cursor-pointer">
                  <User className="size-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <div className="px-2 py-1.5 text-sm text-muted-foreground wrap-break-word whitespace-normal">
                  {(() => {
                    const email =
                      "useruseruseruseruseruseruseruseruseruseruseruseruseruser@example.com";
                    const [username] = email.split("@");
                    return username;
                  })()}
                </div>
                <DropdownMenuSeparator />
                <Button
                  variant="ghost"
                  className="w-full justify-start cursor-pointer"
                  onClick={() => {
                    // TODO: 로그아웃 로직
                    console.log("로그아웃");
                  }}
                >
                  <LogOut className="mr-2 size-4" />
                  로그아웃
                </Button>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        {/* 할 일 목록 및 필터 */}
        <main className="space-y-6">
          {/* 툴바: 검색, 필터, 정렬 */}
          <Card className="p-4">
            <div className="flex flex-col gap-4 md:flex-row md:items-center">
              {/* 검색 입력창 */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="제목 또는 설명으로 검색..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* 우선순위 필터 */}
                <Select
                  value={priorityFilter}
                  onValueChange={(value) =>
                    setPriorityFilter(value as Priority | "all")
                  }
                >
                  <SelectTrigger className="w-34">
                    <SelectValue placeholder="우선순위" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">우선순위</SelectItem>
                    <SelectItem value="high">높음</SelectItem>
                    <SelectItem value="medium">보통</SelectItem>
                    <SelectItem value="low">낮음</SelectItem>
                  </SelectContent>
                </Select>

                {/* 상태 필터 */}
                <Select
                  value={statusFilter}
                  onValueChange={(value) =>
                    setStatusFilter(
                      value as "all" | "completed" | "pending" | "delayed"
                    )
                  }
                >
                  <SelectTrigger className="w-34">
                    <SelectValue placeholder="상태" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">상태</SelectItem>
                    <SelectItem value="pending">진행중</SelectItem>
                    <SelectItem value="completed">완료</SelectItem>
                    <SelectItem value="delayed">지연</SelectItem>
                  </SelectContent>
                </Select>

                {/* 정렬 기준 */}
                <Select
                  value={sortBy}
                  onValueChange={(value) =>
                    setSortBy(value as "created_date" | "due_date" | "priority")
                  }
                >
                  <SelectTrigger className="w-38">
                    <SortAsc className="mr-2 size-4" />
                    <SelectValue placeholder="정렬" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="created_date">생성일순</SelectItem>
                    <SelectItem value="due_date">마감일순</SelectItem>
                    <SelectItem value="priority">우선순위순</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>

          {/* 할 일 목록 */}
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold">할 일 목록</h2>

              {/* 할 일 추가 버튼 - Card 외부 우측 */}
              <div className="flex justify-end">
                <Button
                  onClick={() => {
                    setEditingTodo(null);
                    setIsFormOpen(true);
                  }}
                  className="cursor-pointer"
                >
                  <Plus className="mr-2 size-4" />할 일 추가
                </Button>
              </div>
            </div>

            {/* 통계 뱃지 */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className="text-sm bg-white dark:bg-card"
              >
                전체 {todoStats.total}
              </Badge>
              <Badge
                variant="outline"
                className="text-sm text-status-completed border-status-completed bg-white dark:bg-card"
              >
                완료 {todoStats.completed}
              </Badge>
              <Badge
                variant="outline"
                className="text-sm text-status-pending border-status-pending bg-white dark:bg-card"
              >
                진행중 {todoStats.pending}
              </Badge>
              <Badge
                variant="outline"
                className="text-sm text-status-delayed border-status-delayed bg-white dark:bg-card"
              >
                지연 {todoStats.delayed}
              </Badge>
            </div>

            <TodoList
              todos={filteredAndSortedTodos}
              onToggleComplete={handleToggleComplete}
              onEdit={handleStartEdit}
              onDelete={handleDeleteTodo}
            />
          </div>
        </main>

        {/* 할 일 추가/편집 모달 */}
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingTodo ? "할 일 수정" : "새 할 일 추가"}
              </DialogTitle>
            </DialogHeader>
            <TodoForm
              defaultValues={
                editingTodo
                  ? {
                      title: editingTodo.title,
                      description: editingTodo.description || undefined,
                      due_date: editingTodo.due_date || undefined,
                      priority: editingTodo.priority || undefined,
                      category: editingTodo.category || undefined,
                    }
                  : undefined
              }
              onSubmit={editingTodo ? handleEditTodo : handleAddTodo}
              onCancel={handleCancelForm}
            />
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default TodoPage;
