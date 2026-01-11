-- ============================================
-- AI Todo Manager - Supabase Schema
-- ============================================
-- 이 스크립트는 Supabase SQL Editor에서 실행하세요.
-- 실행 순서: 1) 확장 활성화 → 2) 테이블 생성 → 3) RLS 활성화 → 4) 정책 추가

-- ============================================
-- 0. 필요한 확장 활성화
-- ============================================
-- pg_trgm 확장: ILIKE 검색 성능 향상을 위한 트라이그램 인덱스 지원

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ============================================
-- 1. 사용자 프로필 테이블 (public.users)
-- ============================================
-- auth.users와 1:1로 연결되는 사용자 프로필 테이블

CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ============================================
-- 2. 할 일 관리 테이블 (public.todos)
-- ============================================

CREATE TABLE IF NOT EXISTS public.todos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  created_date TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  due_date TIMESTAMPTZ,
  priority TEXT CHECK (priority IN ('high', 'medium', 'low')),
  category TEXT[] DEFAULT '{}',
  completed BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ============================================
-- 3. 인덱스 생성
-- ============================================

-- users 테이블 인덱스
CREATE INDEX IF NOT EXISTS idx_users_id ON public.users(id);

-- todos 테이블 인덱스
CREATE INDEX IF NOT EXISTS idx_todos_user_id ON public.todos(user_id);
CREATE INDEX IF NOT EXISTS idx_todos_created_date ON public.todos(created_date DESC);
CREATE INDEX IF NOT EXISTS idx_todos_due_date ON public.todos(due_date);
CREATE INDEX IF NOT EXISTS idx_todos_completed ON public.todos(completed);
CREATE INDEX IF NOT EXISTS idx_todos_priority ON public.todos(priority);
CREATE INDEX IF NOT EXISTS idx_todos_user_completed ON public.todos(user_id, completed);

-- 검색을 위한 인덱스 (ILIKE 검색 최적화)
-- GIN 인덱스는 한국어 텍스트 검색 설정이 필요하므로 제거
-- 대신 일반 인덱스로 ILIKE 검색 성능 향상
CREATE INDEX IF NOT EXISTS idx_todos_title_trgm ON public.todos USING gin(title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_todos_description_trgm ON public.todos USING gin(description gin_trgm_ops);

-- ============================================
-- 4. 업데이트 시간 자동 갱신 함수
-- ============================================

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- updated_at 자동 갱신 트리거
CREATE TRIGGER set_updated_at_users
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at_todos
  BEFORE UPDATE ON public.todos
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================
-- 5. 사용자 프로필 자동 생성 함수
-- ============================================
-- auth.users에 새 사용자가 생성될 때 public.users에도 자동으로 프로필 생성

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- auth.users에 트리거 생성
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- 6. Row Level Security (RLS) 활성화
-- ============================================

-- users 테이블 RLS 활성화
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- todos 테이블 RLS 활성화
ALTER TABLE public.todos ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 7. RLS 정책: users 테이블
-- ============================================

-- 사용자는 자신의 프로필만 조회 가능
CREATE POLICY "Users can view own profile"
  ON public.users
  FOR SELECT
  USING (auth.uid() = id);

-- 사용자는 자신의 프로필만 수정 가능
CREATE POLICY "Users can update own profile"
  ON public.users
  FOR UPDATE
  USING (auth.uid() = id);

-- 사용자는 자신의 프로필만 삭제 가능
CREATE POLICY "Users can delete own profile"
  ON public.users
  FOR DELETE
  USING (auth.uid() = id);

-- ============================================
-- 8. RLS 정책: todos 테이블
-- ============================================

-- 사용자는 자신의 할 일만 조회 가능
CREATE POLICY "Users can view own todos"
  ON public.todos
  FOR SELECT
  USING (auth.uid() = user_id);

-- 사용자는 자신의 할 일만 생성 가능
CREATE POLICY "Users can insert own todos"
  ON public.todos
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- 사용자는 자신의 할 일만 수정 가능
CREATE POLICY "Users can update own todos"
  ON public.todos
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 사용자는 자신의 할 일만 삭제 가능
CREATE POLICY "Users can delete own todos"
  ON public.todos
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- 9. 완료
-- ============================================
-- 스키마 생성이 완료되었습니다.
-- 
-- 다음 단계:
-- 1. Supabase Dashboard에서 SQL Editor 열기
-- 2. 이 스크립트 전체를 복사하여 실행
-- 3. 테이블 및 정책이 올바르게 생성되었는지 확인
--
-- 확인 쿼리:
-- SELECT * FROM public.users;
-- SELECT * FROM public.todos;

