"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  CheckCircle2,
  Zap,
  Shield,
  TrendingUp,
  ArrowRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/**
 * 랜딩 페이지 컴포넌트입니다.
 * 서비스 소개, 주요 기능 요약, 내부 UI 미리보기를 제공합니다.
 *
 * @returns {JSX.Element} 랜딩 페이지 UI
 */
const LandingPage = () => {
  const router = useRouter();

  /**
   * 인증 상태 확인 및 리다이렉트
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
   * 핵심 가치 데이터
   */
  const coreValues = [
    {
      icon: Zap,
      title: "단순함",
      description: "복잡한 설정 없이 바로 사용",
    },
    {
      icon: Sparkles,
      title: "자동화",
      description: "AI 기반 입력·요약·분석",
    },
    {
      icon: Shield,
      title: "신뢰성",
      description: "사용자 단위 데이터 완전 분리",
    },
    {
      icon: TrendingUp,
      title: "확장성",
      description: "개인 → 팀 단위 확장 가능",
    },
  ];

  /**
   * 주요 기능 데이터
   */
  const features = [
    {
      title: "AI 할 일 자동 생성",
      description:
        "자연어로 입력하면 AI가 할 일을 자동으로 생성하고 우선순위를 설정합니다.",
    },
    {
      title: "스마트 요약 및 분석",
      description:
        "일일/주간 요약과 완료율 분석으로 업무 현황을 한눈에 파악하세요.",
    },
    {
      title: "효율적인 필터링",
      description:
        "우선순위, 카테고리, 진행 상태별로 할 일을 빠르게 찾아보세요.",
    },
    {
      title: "직관적인 관리",
      description:
        "드래그 앤 드롭과 즉시 반영되는 완료 체크로 업무를 효율적으로 관리하세요.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* 헤더 */}
      <header className="border-b bg-card">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 cursor-pointer">
            <div className="flex items-center justify-center size-10 rounded-lg bg-ai-primary text-white">
              <Sparkles className="size-5" />
            </div>
            <span className="text-xl font-bold">DayLog</span>
          </Link>
          <div className="flex items-center gap-3">
            <Button variant="ghost" asChild>
              <Link href="/login">로그인</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">회원가입</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* 히어로 섹션 */}
      <section className="container mx-auto px-4 py-20 flex-1 flex items-center justify-center text-center">
        <div className="space-y-6">
          <div className="flex items-center justify-center gap-3">
            <div className="flex items-center justify-center size-16 rounded-2xl bg-ai-primary text-white">
              <Sparkles className="size-8" />
            </div>
            <h1 className="text-5xl font-bold tracking-tight md:text-6xl">
              DayLog
            </h1>
          </div>
          <p className="mx-auto text-xl text-muted-foreground md:text-2xl">
            AI 기반 할 일 관리로 더 스마트하게 업무를 정리하세요
          </p>
          <p className="mx-auto text-lg max-w-2xl text-muted-foreground break-keep">
            기본적인 할 일 관리 기능과 더불어 AI를 활용한 자동 생성·요약·분석
            기능을 제공하여 사용자의 업무 정리와 우선순위 판단을 돕습니다.
          </p>
          <div className="flex flex-col items-center justify-center gap-4 pt-4 sm:flex-row">
            <Button size="lg" asChild>
              <Link href="/signup">
                무료로 시작하기
                <ArrowRight className="ml-2 size-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="bg-white">
              <Link href="/login">로그인</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 핵심 가치 섹션 */}
      <section className="border-y bg-muted/30 py-16 flex-1 flex items-center justify-center text-center">
        <div className="container mx-auto px-4">
          <h2 className="mb-12 text-center text-3xl font-bold">핵심 가치</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {coreValues.map((value) => {
              const Icon = value.icon;
              return (
                <Card key={value.title} className="text-center">
                  <CardHeader>
                    <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-lg bg-ai-primary/10 text-ai-primary">
                      <Icon className="size-6" />
                    </div>
                    <CardTitle className="text-xl">{value.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription>{value.description}</CardDescription>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 주요 기능 섹션 */}
      <section className="container mx-auto px-4 py-20 flex-1 flex items-center flex-col justify-center text-center">
        <div className="text-center mb-12">
          <h2 className="mb-4 text-3xl font-bold">주요 기능</h2>
          <p className="text-lg text-muted-foreground">
            AI 기반 할 일 관리의 강력한 기능들을 만나보세요
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {features.map((feature, index) => (
            <Card
              key={index}
              className="group transition-all hover:shadow-lg hover:border-ai-primary/20"
            >
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-ai-primary/10 text-ai-primary transition-colors group-hover:bg-ai-primary/20">
                    <CheckCircle2 className="size-6" />
                  </div>
                  <CardTitle className="text-xl font-semibold">
                    {feature.title}
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base leading-relaxed text-muted-foreground">
                  {feature.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* CTA 섹션 */}
      <section className="border-t bg-ai-bg-soft py-20 flex-1 flex items-center justify-center text-center">
        <div className="container mx-auto px-4 text-center">
          <div className="mx-auto max-w-2xl space-y-6">
            <h2 className="text-3xl font-bold">지금 시작하세요</h2>
            <p className="text-lg text-muted-foreground">
              AI 기반 할 일 관리를 통해 더 효율적인 업무 환경을 만들어보세요
            </p>
            <div className="flex flex-col items-center justify-center gap-4 pt-4 sm:flex-row">
              <Button size="lg" asChild>
                <Link href="/signup">
                  무료로 시작하기
                  <ArrowRight className="ml-2 size-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="bg-white">
                <Link href="/login">이미 계정이 있으신가요?</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 푸터 */}
      <footer className="border-t bg-card py-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center justify-between gap-4 text-center text-sm text-muted-foreground sm:flex-row">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4" />
              <span>DayLog © 2025</span>
            </div>
            <div className="flex gap-4">
              <button
                onClick={() => {
                  router.push("/todo");
                }}
                className="flex items-center gap-2 hover:text-foreground cursor-pointer transition-colors"
              >
                <Sparkles className="size-4" />
                샘플 보러가기
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
