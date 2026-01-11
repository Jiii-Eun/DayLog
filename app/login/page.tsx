"use client";

import * as React from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Field,
  FieldContent,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";

/**
 * 로그인 페이지 컴포넌트입니다.
 * 이메일/비밀번호를 통한 사용자 인증을 제공합니다.
 *
 * @returns {JSX.Element} 로그인 페이지 UI
 */
const LoginPage = () => {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  /**
   * 로그인 폼 제출 핸들러
   */
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      // TODO: Supabase Auth 로그인 로직 구현
      console.log("로그인 시도:", { email, password });
      // 임시로 성공 처리
      await new Promise((resolve) => setTimeout(resolve, 1000));
      // 로그인 성공 후 리다이렉트는 Supabase Auth 구현 시 처리
    } catch (err) {
      setError(err instanceof Error ? err.message : "로그인에 실패했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-8">
        {/* 서비스 로고 및 소개 */}
        <div className="text-center space-y-4">
          <Link
            href="/"
            className="flex items-center justify-center gap-3 cursor-pointer"
          >
            <div className="flex items-center justify-center size-12 rounded-xl bg-ai-primary text-white">
              <Sparkles className="size-6" />
            </div>
            <h1 className="text-3xl font-bold">DayLog</h1>
          </Link>
          <p className="text-muted-foreground text-sm">
            AI 기반 할 일 관리로 더 스마트하게 업무를 정리하세요
          </p>
        </div>

        {/* 로그인 폼 카드 */}
        <Card>
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl">로그인</CardTitle>
            <CardDescription>
              이메일과 비밀번호를 입력하여 로그인하세요
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <FieldGroup>
                {/* 이메일 입력 필드 */}
                <Field orientation="vertical">
                  <FieldLabel htmlFor="email">
                    이메일 <span className="text-destructive">*</span>
                  </FieldLabel>
                  <FieldContent>
                    <Input
                      id="email"
                      type="email"
                      placeholder="your@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={isLoading}
                      aria-label="이메일 주소"
                      aria-invalid={error ? "true" : "false"}
                    />
                  </FieldContent>
                </Field>

                {/* 비밀번호 입력 필드 */}
                <Field orientation="vertical">
                  <FieldLabel htmlFor="password">
                    비밀번호 <span className="text-destructive">*</span>
                  </FieldLabel>
                  <FieldContent>
                    <Input
                      id="password"
                      type="password"
                      placeholder="비밀번호를 입력하세요"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={isLoading}
                      aria-label="비밀번호"
                      aria-invalid={error ? "true" : "false"}
                    />
                  </FieldContent>
                </Field>
              </FieldGroup>

              {/* 에러 메시지 */}
              {error && (
                <div
                  className="rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-sm p-3"
                  role="alert"
                  aria-live="polite"
                >
                  {error}
                </div>
              )}

              {/* 로그인 버튼 */}
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading || !email || !password}
              >
                {isLoading ? "로그인 중..." : "로그인"}
              </Button>
            </form>

            {/* 회원가입 링크 */}
            <div className="mt-6 text-center text-sm">
              <span className="text-muted-foreground">계정이 없으신가요? </span>
              <Link
                href="/signup"
                className="text-primary font-medium hover:underline"
              >
                회원가입
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* 추가 정보 */}
        <div className="text-center text-xs text-muted-foreground">
          <p>AI 기반 할 일 자동 생성 및 분석 기능을 제공합니다</p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
