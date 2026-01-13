"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { createClient } from "@/lib/supabase/client";

/**
 * 로그인 페이지 컴포넌트입니다.
 * 이메일/비밀번호를 통한 사용자 인증을 제공합니다.
 *
 * @returns {JSX.Element} 로그인 페이지 UI
 */
const LoginPage = () => {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<{
    email?: string;
    password?: string;
  }>({});
  const [touchedFields, setTouchedFields] = React.useState<{
    email?: boolean;
    password?: boolean;
  }>({});
  const [isEmailNotVerified, setIsEmailNotVerified] = React.useState(false);
  const [loginEmail, setLoginEmail] = React.useState<string>("");

  /**
   * 로그인 상태 확인 및 리다이렉트
   */
  React.useEffect(() => {
    const checkAuthAndRedirect = async () => {
      try {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        // 로그인 상태면 /todo로 리다이렉트
        if (session) {
          router.push("/todo");
        }
      } catch (error) {
        console.error("인증 상태 확인 에러:", error);
      }
    };

    checkAuthAndRedirect();
  }, [router]);

  /**
   * 이메일 형식 유효성 검사
   */
  const validateEmail = (email: string): string | null => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return "올바른 이메일 형식을 입력해주세요.";
    }
    return null;
  };

  /**
   * 이메일 필드 blur 핸들러
   */
  const handleEmailBlur = () => {
    setTouchedFields((prev) => ({ ...prev, email: true }));
    if (email) {
      const emailError = validateEmail(email);
      if (emailError) {
        setFieldErrors((prev) => ({ ...prev, email: emailError }));
      } else {
        setFieldErrors((prev) => ({ ...prev, email: undefined }));
      }
    } else {
      setFieldErrors((prev) => ({ ...prev, email: undefined }));
    }
  };

  /**
   * 비밀번호 필드 blur 핸들러
   */
  const handlePasswordBlur = () => {
    setTouchedFields((prev) => ({ ...prev, password: true }));
    if (!password) {
      setFieldErrors((prev) => ({
        ...prev,
        password: "비밀번호를 입력해주세요.",
      }));
    } else {
      setFieldErrors((prev) => ({ ...prev, password: undefined }));
    }
  };

  /**
   * 이메일 클라이언트 URL 가져오기
   */
  const getEmailClientUrl = (email: string): string | null => {
    const domain = email.split("@")[1]?.toLowerCase();
    if (!domain) return null;
    const emailClientMap: Record<string, string> = {
      "gmail.com": "https://mail.google.com",
      "outlook.com": "https://outlook.live.com",
      "hotmail.com": "https://outlook.live.com",
      "yahoo.com": "https://mail.yahoo.com",
      "naver.com": "https://mail.naver.com",
      "daum.net": "https://mail.daum.net",
      "kakao.com": "https://mail.kakao.com",
    };
    return emailClientMap[domain] || null;
  };

  /**
   * 로그인 폼 제출 핸들러
   */
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsEmailNotVerified(false);
    setLoginEmail("");

    // 모든 필드를 touched로 표시
    setTouchedFields({
      email: true,
      password: true,
    });

    // 이메일 유효성 검사
    const emailError = validateEmail(email);
    if (emailError) {
      setFieldErrors((prev) => ({ ...prev, email: emailError }));
      return;
    }

    // 비밀번호 유효성 검사
    if (!password) {
      setFieldErrors((prev) => ({
        ...prev,
        password: "비밀번호를 입력해주세요.",
      }));
      return;
    }

    // 모든 필드 에러 초기화
    setFieldErrors({});
    setIsLoading(true);

    try {
      const supabase = createClient();

      // Supabase Auth 로그인
      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password,
        });

      if (signInError) {
        console.error("Supabase 로그인 에러:", signInError);
        const errorMessage = signInError.message || "";

        // 이메일 미인증 에러 확인
        if (
          errorMessage.toLowerCase().includes("email not confirmed") ||
          errorMessage.toLowerCase().includes("email_not_confirmed") ||
          errorMessage.toLowerCase().includes("email_not_verified")
        ) {
          setIsEmailNotVerified(true);
          setLoginEmail(email.trim());
          setError("이메일이 활성화되지 않았습니다.");
        } else {
          setError("이메일 또는 비밀번호가 올바르지 않습니다.");
        }
        setIsLoading(false);
        return;
      }

      // 로그인 성공 확인
      if (data.session) {
        // 로그인 성공 시 /todo로 이동
        router.push("/todo");
        router.refresh(); // 세션 갱신
      } else {
        setError("로그인에 실패했습니다. 다시 시도해주세요.");
        setIsLoading(false);
      }
    } catch (err) {
      console.error("로그인 예외 발생:", err);
      setError("로그인 중 예상치 못한 오류가 발생했습니다. 다시 시도해주세요.");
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
                <Field
                  orientation="vertical"
                  data-invalid={fieldErrors.email ? "true" : "false"}
                >
                  <FieldLabel htmlFor="email">
                    이메일 <span className="text-destructive">*</span>
                  </FieldLabel>
                  <FieldContent>
                    <Input
                      id="email"
                      type="email"
                      placeholder="your@email.com"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setFieldErrors((prev) => ({
                          ...prev,
                          email: undefined,
                        }));
                      }}
                      onBlur={handleEmailBlur}
                      required
                      disabled={isLoading}
                      aria-label="이메일 주소"
                      aria-invalid={fieldErrors.email ? "true" : "false"}
                    />
                    {touchedFields.email && fieldErrors.email && (
                      <FieldError className="text-xs text-destructive mt-1">
                        {fieldErrors.email}
                      </FieldError>
                    )}
                  </FieldContent>
                </Field>

                {/* 비밀번호 입력 필드 */}
                <Field
                  orientation="vertical"
                  data-invalid={fieldErrors.password ? "true" : "false"}
                >
                  <FieldLabel htmlFor="password">
                    비밀번호 <span className="text-destructive">*</span>
                  </FieldLabel>
                  <FieldContent>
                    <Input
                      id="password"
                      type="password"
                      placeholder="비밀번호를 입력하세요"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setFieldErrors((prev) => ({
                          ...prev,
                          password: undefined,
                        }));
                      }}
                      onBlur={handlePasswordBlur}
                      required
                      disabled={isLoading}
                      aria-label="비밀번호"
                      aria-invalid={fieldErrors.password ? "true" : "false"}
                    />
                    {touchedFields.password && fieldErrors.password && (
                      <FieldError className="text-xs text-destructive mt-1">
                        {fieldErrors.password}
                      </FieldError>
                    )}
                  </FieldContent>
                </Field>
              </FieldGroup>

              {/* 에러 메시지 */}
              {error && (
                <div
                  className="rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-sm p-3 flex items-center justify-between gap-3"
                  role="alert"
                  aria-live="polite"
                >
                  <span>{error}</span>
                  {isEmailNotVerified && loginEmail && (
                    <Button
                      type="button"
                      variant="outline"
                      asChild
                      className="cursor-pointer shrink-0"
                    >
                      <a
                        href={getEmailClientUrl(loginEmail) || "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2"
                      >
                        인증하러가기
                      </a>
                    </Button>
                  )}
                </div>
              )}

              {/* 로그인 버튼 */}
              <Button
                type="submit"
                className="w-full"
                disabled={
                  isLoading ||
                  !email ||
                  !password ||
                  !!fieldErrors.email ||
                  !!fieldErrors.password
                }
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
