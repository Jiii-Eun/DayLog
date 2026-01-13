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
 * 회원가입 페이지 컴포넌트입니다.
 * 이메일/비밀번호를 통한 신규 사용자 등록을 제공합니다.
 *
 * @returns {JSX.Element} 회원가입 페이지 UI
 */
const SignupPage = () => {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);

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
  const [fieldErrors, setFieldErrors] = React.useState<{
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [serverEmailError, setServerEmailError] = React.useState<string | null>(
    null
  );
  const [touchedFields, setTouchedFields] = React.useState<{
    email?: boolean;
    password?: boolean;
    confirmPassword?: boolean;
  }>({});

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
   * 비밀번호 유효성 검사
   */
  const validatePassword = (password: string): string | null => {
    if (password.length < 6) {
      return "비밀번호는 최소 6자 이상이어야 합니다.";
    }
    return null;
  };

  /**
   * Supabase 오류 메시지를 사용자 친화적인 메시지로 변환
   */
  const getErrorMessage = (errorMessage: string): string => {
    const message = errorMessage.toLowerCase();

    // 이미 등록된 이메일 관련
    if (
      message.includes("user already registered") ||
      message.includes("already registered") ||
      message.includes("email already exists") ||
      message.includes("user already exists")
    ) {
      return "이미 등록된 이메일입니다. 로그인을 시도해주세요.";
    }

    // 이메일 형식 오류 관련
    if (
      message.includes("invalid email") ||
      (message.includes("email address") && message.includes("invalid")) ||
      message.includes("is invalid")
    ) {
      // 이미 등록된 경우와 구분
      if (message.includes("already") || message.includes("registered")) {
        return "이미 등록된 이메일입니다. 로그인을 시도해주세요.";
      }
      return "유효한 이메일 주소를 입력해주세요.";
    }

    // 비밀번호 관련
    if (message.includes("password") || message.includes("password_length")) {
      return "비밀번호가 너무 짧거나 약합니다. 최소 6자 이상 입력해주세요.";
    }

    // 요청 제한
    if (
      message.includes("email rate limit") ||
      message.includes("too many requests") ||
      message.includes("rate limit")
    ) {
      return "요청이 너무 많습니다. 잠시 후 다시 시도해주세요.";
    }

    // 회원가입 비활성화
    if (
      message.includes("signup_disabled") ||
      message.includes("signups disabled")
    ) {
      return "현재 회원가입이 비활성화되어 있습니다.";
    }

    // 기본 에러 메시지에 실제 메시지 포함
    return `회원가입에 실패했습니다: ${errorMessage}`;
  };

  /**
   * 에러 타입에 따라 필드별 에러 설정
   */
  const setFieldError = (errorMessage: string) => {
    const message = errorMessage.toLowerCase();
    const errors: typeof fieldErrors = {};

    // 이메일 관련 에러
    if (
      message.includes("email") ||
      message.includes("user already registered") ||
      message.includes("already registered") ||
      message.includes("email already exists") ||
      message.includes("invalid email") ||
      message.includes("is invalid")
    ) {
      // 서버 오류 메시지 저장 (포커스 아웃 시 표시용)
      setServerEmailError(errorMessage);
      errors.email = errorMessage;
    }
    // 비밀번호 관련 에러
    else if (
      message.includes("password") ||
      message.includes("password_length")
    ) {
      errors.password = errorMessage;
    }
    // 기타 에러는 이메일 필드에 표시
    else {
      setServerEmailError(errorMessage);
      errors.email = errorMessage;
    }

    setFieldErrors(errors);
  };

  /**
   * 이메일 필드 blur 핸들러
   */
  const handleEmailBlur = () => {
    setTouchedFields((prev) => ({ ...prev, email: true }));
    if (email) {
      // 서버 오류가 있으면 우선 표시
      if (serverEmailError) {
        setFieldErrors((prev) => ({ ...prev, email: serverEmailError }));
      } else {
        // 클라이언트 측 형식 검증
        const emailError = validateEmail(email);
        if (emailError) {
          setFieldErrors((prev) => ({ ...prev, email: emailError }));
        } else {
          setFieldErrors((prev) => ({ ...prev, email: undefined }));
        }
      }
    } else {
      // 입력이 없으면 오류 초기화
      setFieldErrors((prev) => ({ ...prev, email: undefined }));
      setServerEmailError(null);
    }
  };

  /**
   * 비밀번호 필드 blur 핸들러
   */
  const handlePasswordBlur = () => {
    setTouchedFields((prev) => ({ ...prev, password: true }));
    if (password) {
      const passwordError = validatePassword(password);
      if (passwordError) {
        setFieldErrors((prev) => ({ ...prev, password: passwordError }));
      } else {
        setFieldErrors((prev) => ({ ...prev, password: undefined }));
      }
      // 비밀번호 확인도 검증
      if (confirmPassword && touchedFields.confirmPassword) {
        if (password !== confirmPassword) {
          setFieldErrors((prev) => ({
            ...prev,
            confirmPassword: "비밀번호가 일치하지 않습니다.",
          }));
        } else {
          setFieldErrors((prev) => ({
            ...prev,
            confirmPassword: undefined,
          }));
        }
      }
    }
  };

  /**
   * 비밀번호 확인 필드 blur 핸들러
   */
  const handleConfirmPasswordBlur = () => {
    setTouchedFields((prev) => ({ ...prev, confirmPassword: true }));
    if (confirmPassword) {
      // 비밀번호 필드에 오류가 있으면 같은 오류 메시지 표시
      if (fieldErrors.password) {
        setFieldErrors((prev) => ({
          ...prev,
          confirmPassword: fieldErrors.password,
        }));
      } else if (password !== confirmPassword) {
        setFieldErrors((prev) => ({
          ...prev,
          confirmPassword: "비밀번호가 일치하지 않습니다.",
        }));
      } else {
        setFieldErrors((prev) => ({
          ...prev,
          confirmPassword: undefined,
        }));
      }
    }
  };

  /**
   * 회원가입 폼 제출 핸들러
   */
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // 모든 필드를 touched로 표시
    setTouchedFields({
      email: true,
      password: true,
      confirmPassword: true,
    });

    // 이메일 유효성 검사
    const emailError = validateEmail(email);
    if (emailError) {
      setFieldErrors((prev) => ({ ...prev, email: emailError }));
      return;
    }

    // 비밀번호 유효성 검사
    const passwordError = validatePassword(password);
    if (passwordError) {
      setFieldErrors((prev) => ({ ...prev, password: passwordError }));
      return;
    }

    // 비밀번호 확인 검사
    if (password !== confirmPassword) {
      setFieldErrors((prev) => ({
        ...prev,
        confirmPassword: "비밀번호가 일치하지 않습니다.",
      }));
      return;
    }

    // 모든 필드 에러 초기화
    setFieldErrors({});
    setIsLoading(true);

    try {
      const supabase = createClient();

      // Supabase Auth 회원가입
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password: password,
      });

      // Supabase 에러 처리 (signUpError는 AuthError 타입)
      if (signUpError) {
        console.error("Supabase 회원가입 에러:", signUpError);
        const errorMessage = signUpError.message || "회원가입에 실패했습니다.";
        const friendlyMessage = getErrorMessage(errorMessage);

        // 필드별 에러 설정
        setFieldError(friendlyMessage);
        setIsLoading(false);

        return;
      }

      // 응답 데이터 로깅 (디버깅용)
      console.log("Supabase 회원가입 응답:", {
        user: data?.user?.email,
        hasSession: !!data?.session,
        needsConfirmation: !data?.session && !!data?.user,
      });

      // 회원가입 성공 처리
      if (data.user) {
        // 이메일 확인이 필요한 경우 (일반적인 경우)
        if (data.user.email && !data.session) {
          // 성공 페이지로 리다이렉트 (이메일 파라미터 포함)
          router.push(
            `/signup/success?email=${encodeURIComponent(data.user.email)}`
          );
        } else if (data.session) {
          // 즉시 로그인된 경우 (이메일 확인 불필요 설정 시)
          router.push("/todo");
        }
      } else {
        // 예상치 못한 응답
        console.warn("회원가입 응답에 사용자 정보가 없습니다:", data);
        const errorMessage =
          "회원가입 응답을 처리할 수 없습니다. 다시 시도해주세요.";
        setFieldError(errorMessage);
        setIsLoading(false);
      }
    } catch (err: unknown) {
      // 예외 처리 (네트워크 오류 등)
      console.error("회원가입 예외 발생:", err);

      let errorMessage =
        "회원가입 중 예상치 못한 오류가 발생했습니다. 다시 시도해주세요.";

      if (err instanceof Error) {
        errorMessage = getErrorMessage(err.message);
      } else if (typeof err === "string") {
        errorMessage = getErrorMessage(err);
      }

      setFieldError(errorMessage);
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

        {/* 회원가입 폼 카드 */}
        <Card>
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl">회원가입</CardTitle>
            <CardDescription>
              이메일과 비밀번호를 입력하여 계정을 만드세요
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
                        // 사용자가 입력하면 서버 오류 및 필드 오류 초기화
                        setServerEmailError(null);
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
                      placeholder="최소 6자 이상"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        // 에러가 있는 경우 사용자가 입력하면 에러 제거
                        if (fieldErrors.password) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            password: undefined,
                          }));
                        }
                        // 비밀번호 변경 시 비밀번호 확인도 다시 검증
                        if (confirmPassword && touchedFields.confirmPassword) {
                          if (e.target.value !== confirmPassword) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              confirmPassword: "비밀번호가 일치하지 않습니다.",
                            }));
                          } else {
                            setFieldErrors((prev) => ({
                              ...prev,
                              confirmPassword: undefined,
                            }));
                          }
                        }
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

                {/* 비밀번호 확인 입력 필드 */}
                <Field
                  orientation="vertical"
                  data-invalid={fieldErrors.confirmPassword ? "true" : "false"}
                >
                  <FieldLabel htmlFor="confirmPassword">
                    비밀번호 확인 <span className="text-destructive">*</span>
                  </FieldLabel>
                  <FieldContent>
                    <Input
                      id="confirmPassword"
                      type="password"
                      placeholder="비밀번호를 다시 입력하세요"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        // 에러가 있는 경우 사용자가 입력하면 에러 제거
                        if (fieldErrors.confirmPassword) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            confirmPassword: undefined,
                          }));
                        }
                      }}
                      onBlur={handleConfirmPasswordBlur}
                      required
                      disabled={isLoading}
                      aria-label="비밀번호 확인"
                      aria-invalid={
                        fieldErrors.confirmPassword ? "true" : "false"
                      }
                    />
                    {touchedFields.confirmPassword &&
                      fieldErrors.confirmPassword && (
                        <FieldError className="text-xs text-destructive mt-1">
                          {fieldErrors.confirmPassword}
                        </FieldError>
                      )}
                  </FieldContent>
                </Field>
              </FieldGroup>

              {/* 회원가입 버튼 */}
              <Button
                type="submit"
                className="w-full"
                disabled={
                  isLoading ||
                  !email ||
                  !password ||
                  !confirmPassword ||
                  password !== confirmPassword ||
                  !!fieldErrors.email ||
                  !!fieldErrors.password ||
                  !!fieldErrors.confirmPassword
                }
              >
                {isLoading ? "가입 중..." : "회원가입"}
              </Button>
            </form>

            {/* 로그인 링크 */}
            <div className="mt-6 text-center text-sm">
              <span className="text-muted-foreground">
                이미 계정이 있으신가요?{" "}
              </span>
              <Link
                href="/login"
                className="text-primary font-medium hover:underline"
              >
                로그인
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

export default SignupPage;
