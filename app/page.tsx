"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Search,
  LogOut,
  User,
  SortAsc,
  Plus,
  Loader2,
  TrendingUp,
  Lightbulb,
  AlertTriangle,
  Target,
  CheckCircle2,
  Calendar,
  BarChart3,
  X,
} from "lucide-react";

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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TodoForm, TodoList } from "@/components/todo";
import type { Todo, Priority, Category } from "@/components/todo/types";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/**
 * 메인 할 일 관리 페이지 컴포넌트입니다.
 * 할 일 목록 표시, 검색, 필터, 정렬 기능을 제공합니다.
 *
 * @returns {JSX.Element} 메인 할 일 관리 페이지 UI
 */
const TodoPage = () => {
  const router = useRouter();

  // 인증 상태 관리
  const [isAuthenticated, setIsAuthenticated] = React.useState<boolean | null>(
    null
  );
  const [userEmail, setUserEmail] = React.useState<string | null>(null);
  const [isLoginRequiredOpen, setIsLoginRequiredOpen] = React.useState(false);
  const [isSampleBannerVisible, setIsSampleBannerVisible] =
    React.useState(true);

  // 샘플 데이터 (비로그인 시 표시용)
  const getSampleTodos = React.useCallback((): Todo[] => {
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
  }, []);

  // 할 일 데이터 (로그인 시 실제 데이터, 비로그인 시 빈 배열)
  const [todos, setTodos] = React.useState<Todo[]>([]);

  /**
   * 할 일 목록 조회
   */
  /**
   * 할 일 목록 조회
   */
  const fetchTodos = React.useCallback(async () => {
    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user?.id) {
        return;
      }

      const { data, error } = await supabase
        .from("todos")
        .select("*")
        .eq("user_id", session.user.id)
        .order("created_date", { ascending: false });

      if (error) {
        console.error("할 일 조회 에러:", error);
        toast.error("할 일 목록을 불러오는 데 실패했습니다.");
        return;
      }

      setTodos((data || []) as Todo[]);
    } catch (err) {
      console.error("할 일 조회 예외 발생:", err);
      toast.error("할 일 목록을 불러오는 중 오류가 발생했습니다.");
    }
  }, []);

  /**
   * 인증 상태 확인 및 할 일 조회
   */
  React.useEffect(() => {
    const checkAuth = async () => {
      try {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        const authenticated = !!session;
        setIsAuthenticated(authenticated);

        // 사용자 이메일 설정
        if (session?.user?.email) {
          setUserEmail(session.user.email);
        } else {
          setUserEmail(null);
        }

        // 비로그인 시 샘플 데이터 표시
        if (!authenticated) {
          setTodos(getSampleTodos());
        } else {
          // 로그인 시 실제 데이터 로드
          const { data, error } = await supabase
            .from("todos")
            .select("*")
            .eq("user_id", session.user.id)
            .order("created_date", { ascending: false });

          if (error) {
            console.error("할 일 조회 에러:", error);
            setTodos([]);
          } else {
            setTodos((data || []) as Todo[]);
          }
        }
      } catch (error) {
        console.error("인증 상태 확인 에러:", error);
        setIsAuthenticated(false);
        setTodos(getSampleTodos());
      }
    };

    checkAuth();
  }, [getSampleTodos]);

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
  const [isFormLoading, setIsFormLoading] = React.useState(false);
  const [deleteTodoId, setDeleteTodoId] = React.useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);

  // AI 요약 상태
  const [analysisData, setAnalysisData] = React.useState<{
    summary: string;
    urgentTasks: string[];
    insights: string[];
    recommendations: string[];
  } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = React.useState(false);
  const [analysisPeriod, setAnalysisPeriod] = React.useState<"today" | "week">(
    "today"
  );
  const [analysisError, setAnalysisError] = React.useState<string | null>(null);
  const [selectedTab, setSelectedTab] = React.useState<"today" | "week">(
    "today"
  );

  // 예제 분석 데이터 생성 함수
  const getSampleAnalysisData = React.useCallback(
    (period: "today" | "week") => {
      if (period === "today") {
        return {
          summary: "총 3개의 할 일 중 1개 완료(33.3%)",
          urgentTasks: ["프로젝트 기획서 작성"],
          insights: [
            "오늘 오후 시간대에 할 일이 집중되어 있습니다.",
            "1개의 긴급 작업이 내일 마감입니다.",
            "완료율이 33.3%로 개선의 여지가 있습니다.",
          ],
          recommendations: [
            "긴급한 업무부터 우선 처리하세요.",
            "오후 일정을 조정하는 것을 고려해 보세요.",
            "완료된 작업을 바탕으로 남은 작업에 집중하세요.",
          ],
        };
      } else {
        return {
          summary: "이번 주 총 3개의 할 일 중 1개 완료(33.3%)",
          urgentTasks: ["프로젝트 기획서 작성"],
          insights: [
            "이번 주 업무와 개인 일정이 균형있게 분포되어 있습니다.",
            "학습 관련 할 일의 완료율이 높습니다.",
            "주간 완료율이 33.3%로 꾸준한 개선이 필요합니다.",
          ],
          recommendations: [
            "다음 주에는 업무와 개인 일정의 우선순위를 명확히 하세요.",
            "완료율을 높이기 위해 작은 목표부터 달성하세요.",
            "주간 리뷰를 통해 패턴을 분석하고 개선하세요.",
          ],
        };
      }
    },
    []
  );

  // 완료율 계산 (분석 결과에서 추출)
  const completionRate = React.useMemo(() => {
    if (!analysisData) return 0;
    const match = analysisData.summary.match(/(\d+(?:\.\d+)?)%/);
    return match ? parseFloat(match[1]) : 0;
  }, [analysisData]);

  /**
   * 비로그인 시 초기 예제 데이터 표시
   */
  React.useEffect(() => {
    if (!isAuthenticated && selectedTab === "today") {
      setAnalysisData(getSampleAnalysisData("today"));
      setAnalysisPeriod("today");
    }
  }, [isAuthenticated, selectedTab, getSampleAnalysisData]);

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

    // 검색 필터 (제목만 검색)
    if (debouncedSearch) {
      filtered = filtered.filter((todo) =>
        todo.title.toLowerCase().includes(debouncedSearch.toLowerCase())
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
    if (!isAuthenticated) {
      setIsFormOpen(false);
      return;
    }

    // 모달을 먼저 닫고 로딩 상태 활성화
    setIsFormOpen(false);
    setIsFormLoading(true);

    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user?.id) {
        toast.error("로그인이 필요합니다.");
        setIsFormLoading(false);
        return;
      }

      const { error } = await supabase.from("todos").insert({
        user_id: session.user.id,
        title: data.title,
        description: data.description || null,
        due_date: data.due_date || null,
        priority: data.priority || null,
        category: data.category || [],
        completed: false,
      });

      if (error) {
        console.error("할 일 추가 에러:", error);
        toast.error("할 일 추가에 실패했습니다.");
        setIsFormLoading(false);
        return;
      }

      toast.success("할 일이 추가되었습니다.");
      // 목록 다시 로드
      await fetchTodos();
    } catch (err) {
      console.error("할 일 추가 예외 발생:", err);
      toast.error("할 일 추가 중 오류가 발생했습니다.");
    } finally {
      setIsFormLoading(false);
    }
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
    if (!editingTodo || !isAuthenticated) {
      setIsFormOpen(false);
      return;
    }

    // 모달을 먼저 닫고 로딩 상태 활성화
    setEditingTodo(null);
    setIsFormOpen(false);
    setIsFormLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("todos")
        .update({
          title: data.title,
          description: data.description || null,
          due_date: data.due_date || null,
          priority: data.priority || null,
          category: data.category || [],
        })
        .eq("id", editingTodo.id);

      if (error) {
        console.error("할 일 수정 에러:", error);
        toast.error("할 일 수정에 실패했습니다.");
        setIsFormLoading(false);
        return;
      }

      toast.success("할 일이 수정되었습니다.");
      // 목록 다시 로드
      await fetchTodos();
    } catch (err) {
      console.error("할 일 수정 예외 발생:", err);
      toast.error("할 일 수정 중 오류가 발생했습니다.");
    } finally {
      setIsFormLoading(false);
    }
  };

  /**
   * 할 일 삭제 확인 핸들러
   */
  const handleDeleteClick = (id: string) => {
    setDeleteTodoId(id);
    setIsDeleteDialogOpen(true);
  };

  /**
   * 할 일 삭제 핸들러
   */
  const handleDeleteTodo = async () => {
    if (!deleteTodoId || !isAuthenticated) {
      setIsDeleteDialogOpen(false);
      return;
    }

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("todos")
        .delete()
        .eq("id", deleteTodoId);

      if (error) {
        console.error("할 일 삭제 에러:", error);
        toast.error("할 일 삭제에 실패했습니다.");
        setIsDeleteDialogOpen(false);
        return;
      }

      toast.success("할 일이 삭제되었습니다.");
      setIsDeleteDialogOpen(false);
      setDeleteTodoId(null);
      // 목록 다시 로드
      await fetchTodos();
    } catch (err) {
      console.error("할 일 삭제 예외 발생:", err);
      toast.error("할 일 삭제 중 오류가 발생했습니다.");
      setIsDeleteDialogOpen(false);
    }
  };

  /**
   * 완료 상태 토글 핸들러
   */
  const handleToggleComplete = async (id: string, completed: boolean) => {
    if (!isAuthenticated) return;

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("todos")
        .update({ completed })
        .eq("id", id);

      if (error) {
        console.error("할 일 완료 상태 업데이트 에러:", error);
        toast.error("상태 변경에 실패했습니다.");
        return;
      }

      // 목록 다시 로드
      await fetchTodos();
    } catch (err) {
      console.error("할 일 완료 상태 업데이트 예외 발생:", err);
      toast.error("상태 변경 중 오류가 발생했습니다.");
    }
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

  /**
   * AI 요약 생성 핸들러
   */
  const handleAnalyze = async (period: "today" | "week") => {
    if (!isAuthenticated) {
      toast.error("로그인이 필요합니다.");
      return;
    }

    setIsAnalyzing(true);
    setAnalysisPeriod(period);
    setAnalysisError(null);

    try {
      const response = await fetch("/api/todos/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ period }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "할 일을 분석하는 중 오류가 발생했습니다."
        );
      }

      if (!result.success || !result.data) {
        throw new Error("응답 데이터가 올바르지 않습니다.");
      }

      setAnalysisData(result.data);
      setAnalysisError(null);
      toast.success("AI 요약이 생성되었습니다!");
    } catch (error) {
      console.error("AI 분석 오류:", error);
      const errorMessage =
        error instanceof Error
          ? error.message
          : "할 일을 분석하는 중 오류가 발생했습니다.";
      setAnalysisError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsAnalyzing(false);
    }
  };

  /**
   * 로그아웃 핸들러
   */
  const handleLogout = async () => {
    try {
      const supabase = createClient();
      const { error: signOutError } = await supabase.auth.signOut();

      if (signOutError) {
        console.error("Supabase 로그아웃 에러:", signOutError);
        toast.error("로그아웃 중 오류가 발생했습니다. 다시 시도해주세요.");
        return;
      }

      // 로그아웃 성공 시 토스트 메시지 표시
      toast.success("로그아웃되었습니다");

      // 화면 재렌더링을 위해 페이지 새로고침
      router.refresh();
      window.location.reload();
    } catch (err) {
      console.error("로그아웃 예외 발생:", err);
      toast.error(
        "로그아웃 중 예상치 못한 오류가 발생했습니다. 다시 시도해주세요."
      );
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* 샘플 페이지 배너 (비로그인 시에만 표시) */}
      {!isAuthenticated && isSampleBannerVisible && (
        <div className="sticky top-0 z-60 w-full bg-yellow-50 dark:bg-yellow-950/20 border-b border-yellow-200 dark:border-yellow-800">
          <div className="container mx-auto px-4 py-2 flex items-center justify-between">
            <p className="text-sm text-yellow-900 dark:text-yellow-200">
              예제용입니다.{" "}
              <Link href="/login" className="underline">
                로그인
              </Link>
              후 이용해주세요.
            </p>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-yellow-900 dark:text-yellow-200 hover:bg-transparent hover:text-yellow-900 dark:hover:text-yellow-200"
              onClick={() => setIsSampleBannerVisible(false)}
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>
      )}

      {/* 헤더 */}
      <header
        className={`sticky z-50 border-b bg-card shadow-sm ${
          !isAuthenticated && isSampleBannerVisible ? "top-[41px]" : "top-0"
        }`}
      >
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 cursor-pointer">
            <div className="flex items-center justify-center size-10 rounded-lg bg-ai-primary text-white">
              <Sparkles className="size-5" />
            </div>
            <span className="text-xl font-bold">DayLog</span>
          </Link>

          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              /* 로그인 상태: 사용자 정보 드롭다운 */
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="cursor-pointer"
                  >
                    <User className="size-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  <div className="px-2 py-1.5 text-sm text-muted-foreground wrap-break-word whitespace-normal">
                    {userEmail ? userEmail.split("@")[0] : "사용자"}
                  </div>
                  <DropdownMenuSeparator />
                  <Button
                    variant="ghost"
                    className="w-full justify-start cursor-pointer"
                    onClick={handleLogout}
                  >
                    <LogOut className="mr-2 size-4" />
                    로그아웃
                  </Button>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              /* 비로그인 상태: 로그인/회원가입 버튼 */
              <div className="flex items-center gap-3">
                <Button variant="ghost" asChild>
                  <Link href="/login">로그인</Link>
                </Button>
                <Button asChild>
                  <Link href="/signup">회원가입</Link>
                </Button>
              </div>
            )}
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

          {/* AI 요약 및 분석 섹션 */}
          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Sparkles className="size-5 text-ai-primary" />
                AI 요약 및 분석
              </h2>
            </div>
            <Tabs
              defaultValue="today"
              className="w-full"
              onValueChange={(value) => {
                const period = value as "today" | "week";
                setSelectedTab(period);
                if (!isAuthenticated) {
                  // 비로그인 시 예제 데이터 표시
                  setAnalysisData(getSampleAnalysisData(period));
                  setAnalysisPeriod(period);
                }
              }}
            >
              <TabsList className="mb-4">
                <TabsTrigger value="today">오늘의 요약</TabsTrigger>
                <TabsTrigger value="week">이번 주 요약</TabsTrigger>
              </TabsList>
              <TabsContent value="today" className="space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">
                    오늘 등록된 할 일을 분석합니다.
                  </p>
                  {isAuthenticated && (
                    <Button
                      onClick={() => handleAnalyze("today")}
                      disabled={isAnalyzing}
                      variant="outline"
                      size="sm"
                      className="bg-white dark:bg-card"
                    >
                      {isAnalyzing && analysisPeriod === "today" ? (
                        <>
                          <Loader2 className="mr-2 size-4 animate-spin" />
                          분석 중...
                        </>
                      ) : (
                        <>
                          <TrendingUp className="mr-2 size-4" />
                          AI 요약 보기
                        </>
                      )}
                    </Button>
                  )}
                </div>

                {/* 로딩 상태 */}
                {isAnalyzing && analysisPeriod === "today" && (
                  <div className="flex flex-col items-center justify-center py-12 space-y-4">
                    <Loader2 className="size-8 animate-spin text-ai-primary" />
                    <p className="text-sm text-muted-foreground">
                      할 일을 분석하고 있습니다...
                    </p>
                  </div>
                )}

                {/* 오류 상태 */}
                {analysisError && analysisPeriod === "today" && (
                  <Card className="border-destructive/50 bg-destructive/10">
                    <CardContent className="pt-6">
                      <div className="flex flex-col items-center justify-center space-y-4">
                        <AlertTriangle className="size-8 text-destructive" />
                        <div className="text-center space-y-2">
                          <p className="text-sm font-medium text-destructive">
                            분석 중 오류가 발생했습니다
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {analysisError}
                          </p>
                        </div>
                        <Button
                          onClick={() => handleAnalyze("today")}
                          variant="outline"
                          size="sm"
                          className="bg-white dark:bg-card"
                        >
                          재시도
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* 분석 결과 */}
                {((isAuthenticated &&
                  analysisData &&
                  analysisPeriod === "today" &&
                  !isAnalyzing) ||
                  (!isAuthenticated &&
                    selectedTab === "today" &&
                    analysisData &&
                    analysisPeriod === "today")) && (
                  <div className="space-y-6">
                    {/* 완료율 카드 */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                          <CheckCircle2 className="size-5 text-ai-primary" />
                          오늘의 완료율
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex items-baseline gap-2">
                          <span className="text-4xl font-bold text-ai-primary">
                            {completionRate.toFixed(1)}
                          </span>
                          <span className="text-lg text-muted-foreground">
                            %
                          </span>
                        </div>
                        <Progress value={completionRate} className="h-3" />
                        <p className="text-sm text-muted-foreground">
                          {analysisData.summary}
                        </p>
                      </CardContent>
                    </Card>

                    {/* 남은 할 일 목록 */}
                    {analysisData.urgentTasks.length > 0 && (
                      <Card className="border-orange-200 dark:border-orange-800 bg-orange-50/50 dark:bg-orange-950/20">
                        <CardHeader>
                          <CardTitle className="text-lg flex items-center gap-2">
                            <AlertTriangle className="size-5 text-orange-600 dark:text-orange-400" />
                            집중해야 할 작업
                          </CardTitle>
                          <CardDescription>
                            오늘 반드시 처리해야 할 긴급한 할 일입니다
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <ul className="space-y-2">
                            {analysisData.urgentTasks.map((task, idx) => (
                              <li
                                key={idx}
                                className="flex items-start gap-2 text-sm"
                              >
                                <span className="text-orange-600 dark:text-orange-400 mt-0.5">
                                  ⚠️
                                </span>
                                <span className="flex-1">{task}</span>
                              </li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    )}

                    {/* 인사이트 카드 */}
                    {analysisData.insights.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="font-semibold text-lg flex items-center gap-2">
                          <Lightbulb className="size-5 text-ai-primary" />
                          인사이트
                        </h3>
                        <div className="grid gap-3 md:grid-cols-2">
                          {analysisData.insights.map((insight, idx) => {
                            // 인사이트 타입에 따라 아이콘 결정
                            let emoji = "💡";
                            if (
                              insight.includes("주의") ||
                              insight.includes("연기") ||
                              insight.includes("지연")
                            ) {
                              emoji = "⚠️";
                            } else if (
                              insight.includes("목표") ||
                              insight.includes("계획") ||
                              insight.includes("추천")
                            ) {
                              emoji = "🎯";
                            }

                            return (
                              <Card key={idx} className="bg-card">
                                <CardContent className="pt-4">
                                  <div className="flex items-start gap-3">
                                    <span className="text-xl">{emoji}</span>
                                    <p className="text-sm flex-1 leading-relaxed">
                                      {insight}
                                    </p>
                                  </div>
                                </CardContent>
                              </Card>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 추천 사항 */}
                    {analysisData.recommendations.length > 0 && (
                      <Card className="border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20">
                        <CardHeader>
                          <CardTitle className="text-lg flex items-center gap-2">
                            <Target className="size-5 text-blue-600 dark:text-blue-400" />
                            실행 가능한 추천
                          </CardTitle>
                          <CardDescription>
                            지금 바로 적용할 수 있는 구체적인 팁입니다
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <ul className="space-y-3">
                            {analysisData.recommendations.map((rec, idx) => (
                              <li
                                key={idx}
                                className="flex items-start gap-3 text-sm"
                              >
                                <span className="shrink-0 mt-0.5 text-blue-600 dark:text-blue-400 font-semibold">
                                  {idx + 1}.
                                </span>
                                <span className="flex-1 leading-relaxed">
                                  {rec}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                )}
              </TabsContent>
              <TabsContent value="week" className="space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">
                    이번 주 등록된 할 일을 분석합니다.
                  </p>
                  {isAuthenticated && (
                    <Button
                      onClick={() => handleAnalyze("week")}
                      disabled={isAnalyzing}
                      variant="outline"
                      size="sm"
                      className="bg-white dark:bg-card"
                    >
                      {isAnalyzing && analysisPeriod === "week" ? (
                        <>
                          <Loader2 className="mr-2 size-4 animate-spin" />
                          분석 중...
                        </>
                      ) : (
                        <>
                          <TrendingUp className="mr-2 size-4" />
                          AI 요약 보기
                        </>
                      )}
                    </Button>
                  )}
                </div>

                {/* 로딩 상태 */}
                {isAnalyzing && analysisPeriod === "week" && (
                  <div className="flex flex-col items-center justify-center py-12 space-y-4">
                    <Loader2 className="size-8 animate-spin text-ai-primary" />
                    <p className="text-sm text-muted-foreground">
                      주간 패턴을 분석하고 있습니다...
                    </p>
                  </div>
                )}

                {/* 오류 상태 */}
                {analysisError && analysisPeriod === "week" && (
                  <Card className="border-destructive/50 bg-destructive/10">
                    <CardContent className="pt-6">
                      <div className="flex flex-col items-center justify-center space-y-4">
                        <AlertTriangle className="size-8 text-destructive" />
                        <div className="text-center space-y-2">
                          <p className="text-sm font-medium text-destructive">
                            분석 중 오류가 발생했습니다
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {analysisError}
                          </p>
                        </div>
                        <Button
                          onClick={() => handleAnalyze("week")}
                          variant="outline"
                          size="sm"
                          className="bg-white dark:bg-card"
                        >
                          재시도
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* 분석 결과 */}
                {((isAuthenticated &&
                  analysisData &&
                  analysisPeriod === "week" &&
                  !isAnalyzing) ||
                  (!isAuthenticated &&
                    selectedTab === "week" &&
                    analysisData &&
                    analysisPeriod === "week")) && (
                  <div className="space-y-6">
                    {/* 주간 완료율 카드 */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                          <BarChart3 className="size-5 text-ai-primary" />
                          이번 주 완료율
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex items-baseline gap-2">
                          <span className="text-4xl font-bold text-ai-primary">
                            {completionRate.toFixed(1)}
                          </span>
                          <span className="text-lg text-muted-foreground">
                            %
                          </span>
                        </div>
                        <Progress value={completionRate} className="h-3" />
                        <p className="text-sm text-muted-foreground">
                          {analysisData.summary}
                        </p>
                      </CardContent>
                    </Card>

                    {/* 긴급한 할 일 */}
                    {analysisData.urgentTasks.length > 0 && (
                      <Card className="border-orange-200 dark:border-orange-800 bg-orange-50/50 dark:bg-orange-950/20">
                        <CardHeader>
                          <CardTitle className="text-lg flex items-center gap-2">
                            <AlertTriangle className="size-5 text-orange-600 dark:text-orange-400" />
                            이번 주 긴급한 할 일
                          </CardTitle>
                          <CardDescription>
                            높은 우선순위로 처리해야 할 작업들입니다
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <ul className="space-y-2">
                            {analysisData.urgentTasks.map((task, idx) => (
                              <li
                                key={idx}
                                className="flex items-start gap-2 text-sm"
                              >
                                <span className="text-orange-600 dark:text-orange-400 mt-0.5">
                                  ⚠️
                                </span>
                                <span className="flex-1">{task}</span>
                              </li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    )}

                    {/* 인사이트 카드 */}
                    {analysisData.insights.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="font-semibold text-lg flex items-center gap-2">
                          <Lightbulb className="size-5 text-ai-primary" />
                          주간 인사이트
                        </h3>
                        <div className="grid gap-3 md:grid-cols-2">
                          {analysisData.insights.map((insight, idx) => {
                            // 인사이트 타입에 따라 이모지 결정
                            let emoji = "💡";
                            if (
                              insight.includes("주의") ||
                              insight.includes("연기") ||
                              insight.includes("지연")
                            ) {
                              emoji = "⚠️";
                            } else if (
                              insight.includes("목표") ||
                              insight.includes("계획") ||
                              insight.includes("추천")
                            ) {
                              emoji = "🎯";
                            } else if (
                              insight.includes("생산") ||
                              insight.includes("완료") ||
                              insight.includes("패턴")
                            ) {
                              emoji = "📊";
                            }

                            return (
                              <Card key={idx} className="bg-card">
                                <CardContent className="pt-4">
                                  <div className="flex items-start gap-3">
                                    <span className="text-xl">{emoji}</span>
                                    <p className="text-sm flex-1 leading-relaxed">
                                      {insight}
                                    </p>
                                  </div>
                                </CardContent>
                              </Card>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 다음 주 계획 제안 */}
                    {analysisData.recommendations.length > 0 && (
                      <Card className="border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20">
                        <CardHeader>
                          <CardTitle className="text-lg flex items-center gap-2">
                            <Calendar className="size-5 text-blue-600 dark:text-blue-400" />
                            다음 주 계획 제안
                          </CardTitle>
                          <CardDescription>
                            이번 주 패턴을 바탕으로 한 실행 가능한 추천입니다
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <ul className="space-y-3">
                            {analysisData.recommendations.map((rec, idx) => (
                              <li
                                key={idx}
                                className="flex items-start gap-3 text-sm"
                              >
                                <span className="shrink-0 mt-0.5 text-blue-600 dark:text-blue-400 font-semibold">
                                  {idx + 1}.
                                </span>
                                <span className="flex-1 leading-relaxed">
                                  {rec}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </Card>

          {/* 할 일 목록 */}
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold">할 일 목록</h2>

              {/* 할 일 추가 버튼 - Card 외부 우측 */}
              <div className="flex justify-end">
                <Button
                  onClick={() => {
                    if (!isAuthenticated) {
                      // 비로그인 시 로그인 필요 모달 표시
                      setIsLoginRequiredOpen(true);
                    } else {
                      // 로그인 시 모달 열기
                      setEditingTodo(null);
                      setIsFormOpen(true);
                    }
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
              onDelete={handleDeleteClick}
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
              isLoading={isFormLoading}
            />
          </DialogContent>
        </Dialog>

        {/* 로그인 필요 모달 */}
        <AlertDialog
          open={isLoginRequiredOpen}
          onOpenChange={setIsLoginRequiredOpen}
        >
          <AlertDialogContent className="min-w-[300px]">
            <AlertDialogHeader>
              <AlertDialogTitle>로그인 필요</AlertDialogTitle>
              <AlertDialogDescription>
                로그인 후 이용가능합니다.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>확인</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  setIsLoginRequiredOpen(false);
                  router.push("/login");
                }}
              >
                로그인하러가기
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* 삭제 확인 모달 */}
        <AlertDialog
          open={isDeleteDialogOpen}
          onOpenChange={setIsDeleteDialogOpen}
        >
          <AlertDialogContent className="min-w-[260px]">
            <AlertDialogHeader>
              <AlertDialogTitle>할 일 삭제</AlertDialogTitle>
              <AlertDialogDescription>삭제하시겠습니까?</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>확인</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteTodo}
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                삭제
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
};

export default TodoPage;
