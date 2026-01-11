"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Sparkles, Mail, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/**
 * 회원가입 성공 페이지 컨텐츠 컴포넌트입니다.
 * 이메일 확인 안내 및 이메일 클라이언트 링크를 제공합니다.
 *
 * @returns {JSX.Element} 회원가입 성공 페이지 UI
 */
const SuccessSignupContent = () => {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") || "";

  /**
   * 이메일 도메인으로부터 이메일 클라이언트 URL 생성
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

  const emailClientUrl = email ? getEmailClientUrl(email) : null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <Card className="text-center">
          <CardHeader className="space-y-4 pb-4">
            <div className="flex items-center justify-center">
              <div className="flex items-center justify-center size-16 rounded-full bg-green-100 dark:bg-green-900/30">
                <Mail className="size-8 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <div className="space-y-2">
              <CardTitle className="text-2xl">회원가입 완료</CardTitle>
              <CardDescription className="text-base">
                {email
                  ? `${email}로 회원가입이 완료되었습니다.`
                  : "회원가입이 완료되었습니다."}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                이메일을 확인하여 계정을 활성화해주세요.
              </p>
              {emailClientUrl && (
                <div className="pt-2">
                  <Button asChild className="w-full" variant="outline">
                    <a
                      href={emailClientUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2"
                    >
                      <Mail className="size-4" />
                      이메일 확인하러 가기
                      <ArrowRight className="size-4" />
                    </a>
                  </Button>
                </div>
              )}
            </div>

            <div className="pt-4 border-t">
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  이메일을 받지 못하셨나요?
                </p>
                <div className="flex flex-col gap-2">
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/signup">다시 회원가입</Link>
                  </Button>
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/login">로그인으로 이동</Link>
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 홈으로 가기 링크 */}
        <div className="mt-6 text-center">
          <Link
            href="/"
            className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <Sparkles className="size-4" />
            <span>DayLog 홈으로</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

/**
 * 회원가입 성공 페이지 컴포넌트입니다.
 * Suspense로 감싸서 useSearchParams 사용을 안전하게 처리합니다.
 *
 * @returns {JSX.Element} 회원가입 성공 페이지 UI
 */
const SuccessSignupPage = () => {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center">
              <div className="size-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
            <p className="text-sm text-muted-foreground">로딩 중...</p>
          </div>
        </div>
      }
    >
      <SuccessSignupContent />
    </React.Suspense>
  );
};

export default SuccessSignupPage;
