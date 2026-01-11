/**
 * 할 일 관련 타입 정의
 */

/**
 * 우선순위 레벨
 */
export type Priority = "high" | "medium" | "low";

/**
 * 카테고리 타입 (기본 카테고리 + 커스텀 카테고리)
 */
export type Category = "업무" | "개인" | "학습" | string;

/**
 * 할 일 데이터 타입
 */
export interface Todo {
  id: string;
  user_id: string;
  title: string;
  description?: string | null;
  created_date: string; // ISO 8601 형식
  due_date?: string | null; // ISO 8601 형식
  priority?: Priority | null;
  category?: Category[] | null;
  completed: boolean;
}

/**
 * 할 일 생성/수정을 위한 폼 데이터 타입
 */
export interface TodoFormData {
  title: string;
  description?: string;
  due_date?: string;
  priority?: Priority;
  category?: Category[];
}
