import { google } from "@ai-sdk/google";
import { generateObject } from "ai";
import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * 할 일 목록을 분석하여 요약과 인사이트를 제공하는 API Route
 * Gemini API (gemini-2.5-flash)를 사용하여 분석합니다.
 */

// 응답 스키마 정의
const TodoAnalysisSchema = z.object({
  summary: z.string().describe("할 일 목록의 요약 (완료율, 총 개수 등 포함)"),
  urgentTasks: z.array(z.string()).describe("긴급한 할 일 제목 목록"),
  insights: z.array(z.string()).describe("인사이트 (시간대별 집중도, 우선순위 분포 등)"),
  recommendations: z.array(z.string()).describe("실행 가능한 추천 사항"),
});

export type TodoAnalysisResponse = z.infer<typeof TodoAnalysisSchema>;

export async function POST(request: NextRequest) {
  try {
    // API 키 확인
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "AI 서비스가 설정되지 않았습니다. 관리자에게 문의해주세요." },
        { status: 500 }
      );
    }

    // 인증 확인
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 }
      );
    }

    // 요청 본문 파싱
    let body;
    try {
      body = await request.json();
    } catch (parseError) {
      return NextResponse.json(
        { error: "요청 형식이 올바르지 않습니다. JSON 형식으로 요청해주세요." },
        { status: 400 }
      );
    }

    const { period } = body; // "today" 또는 "week"

    if (!period || !["today", "week"].includes(period)) {
      return NextResponse.json(
        { error: "분석 기간이 올바르지 않습니다. 'today' 또는 'week'를 입력해주세요." },
        { status: 400 }
      );
    }

    // 현재 날짜/시간 정보 생성 (한국 시간 기준)
    const now = new Date();
    const koreaTime = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Seoul" }));
    const todayStr = koreaTime.toISOString().split("T")[0]; // YYYY-MM-DD

    // 할 일 목록 조회
    let query = supabase
      .from("todos")
      .select("*")
      .eq("user_id", user.id)
      .order("created_date", { ascending: false });

    if (period === "today") {
      // 오늘 날짜의 할 일만 조회
      const startOfDay = new Date(koreaTime);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(koreaTime);
      endOfDay.setHours(23, 59, 59, 999);

      query = query
        .gte("due_date", startOfDay.toISOString())
        .lte("due_date", endOfDay.toISOString());
    } else if (period === "week") {
      // 이번 주의 할 일 조회
      const startOfWeek = new Date(koreaTime);
      startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay()); // 일요일
      startOfWeek.setHours(0, 0, 0, 0);
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(endOfWeek.getDate() + 6); // 토요일
      endOfWeek.setHours(23, 59, 59, 999);

      query = query
        .gte("due_date", startOfWeek.toISOString())
        .lte("due_date", endOfWeek.toISOString());
    }

    const { data: todos, error: fetchError } = await query;

    if (fetchError) {
      console.error("할 일 조회 오류:", fetchError);
      return NextResponse.json(
        { error: "할 일 목록을 불러오는 중 오류가 발생했습니다." },
        { status: 500 }
      );
    }

    if (!todos || todos.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          summary: period === "today" ? "오늘 등록된 할 일이 없습니다." : "이번 주 등록된 할 일이 없습니다.",
          urgentTasks: [],
          insights: [],
          recommendations: ["새로운 할 일을 추가해보세요!"],
        },
      });
    }

    // 통계 계산
    const totalCount = todos.length;
    const completedCount = todos.filter((todo) => todo.completed).length;
    const completionRate = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

    // 우선순위별 통계
    const highPriorityTodos = todos.filter((todo) => todo.priority === "high");
    const mediumPriorityTodos = todos.filter((todo) => todo.priority === "medium");
    const lowPriorityTodos = todos.filter((todo) => todo.priority === "low");
    
    const highPriorityCount = highPriorityTodos.length;
    const mediumPriorityCount = mediumPriorityTodos.length;
    const lowPriorityCount = lowPriorityTodos.length;
    
    // 우선순위별 완료율
    const highCompletedCount = highPriorityTodos.filter((todo) => todo.completed).length;
    const mediumCompletedCount = mediumPriorityTodos.filter((todo) => todo.completed).length;
    const lowCompletedCount = lowPriorityTodos.filter((todo) => todo.completed).length;
    
    const highCompletionRate = highPriorityCount > 0 ? (highCompletedCount / highPriorityCount) * 100 : 0;
    const mediumCompletionRate = mediumPriorityCount > 0 ? (mediumCompletedCount / mediumPriorityCount) * 100 : 0;
    const lowCompletionRate = lowPriorityCount > 0 ? (lowCompletedCount / lowPriorityCount) * 100 : 0;

    // 시간대별 집중도 분석
    const timeSlots: { [key: string]: number } = {
      아침: 0,
      오전: 0,
      오후: 0,
      저녁: 0,
    };

    // 요일별 분석
    const dayOfWeekCount: { [key: string]: number } = {
      일요일: 0,
      월요일: 0,
      화요일: 0,
      수요일: 0,
      목요일: 0,
      금요일: 0,
      토요일: 0,
    };

    // 마감일 준수율 및 연기된 할 일 분석
    let onTimeCount = 0;
    let delayedCount = 0;
    const delayedTasks: string[] = [];
    const completedOnTime: string[] = [];

    todos.forEach((todo) => {
      if (todo.due_date) {
        const dueDate = new Date(todo.due_date);
        const hour = dueDate.getHours();
        const dayOfWeek = dueDate.getDay();
        const dayNames = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
        
        // 시간대별 분포
        if (hour >= 6 && hour < 9) timeSlots.아침++;
        else if (hour >= 9 && hour < 12) timeSlots.오전++;
        else if (hour >= 12 && hour < 18) timeSlots.오후++;
        else if (hour >= 18 && hour < 24) timeSlots.저녁++;
        
        // 요일별 분포
        dayOfWeekCount[dayNames[dayOfWeek]]++;
        
        // 마감일 준수율 계산
        const dueDateOnly = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());
        const todayOnly = new Date(koreaTime.getFullYear(), koreaTime.getMonth(), koreaTime.getDate());
        
        if (todo.completed) {
          // 완료된 작업: 마감일 이전 또는 당일에 완료되었는지 확인
          if (dueDateOnly >= todayOnly) {
            // 마감일이 아직 지나지 않았거나 오늘인 경우 - 준수
            onTimeCount++;
            completedOnTime.push(todo.title);
          } else {
            // 마감일이 지난 후 완료된 경우 - 연기
            delayedCount++;
            delayedTasks.push(todo.title);
          }
        } else {
          // 미완료 작업
          if (dueDateOnly < todayOnly) {
            // 마감일이 지난 경우 - 연기
            delayedCount++;
            delayedTasks.push(todo.title);
          }
          // 마감일이 아직 지나지 않은 미완료 작업은 준수율 계산에서 제외
        }
      }
    });

    // 마감일이 있는 할 일만 기준으로 준수율 계산
    const todosWithDueDate = todos.filter((todo) => todo.due_date);
    const onTimeRate = todosWithDueDate.length > 0 ? (onTimeCount / todosWithDueDate.length) * 100 : 0;

    // 카테고리별 분석
    const categoryStats: { [key: string]: { total: number; completed: number } } = {};
    todos.forEach((todo) => {
      if (todo.category && Array.isArray(todo.category)) {
        todo.category.forEach((cat: string) => {
          if (!categoryStats[cat]) {
            categoryStats[cat] = { total: 0, completed: 0 };
          }
          categoryStats[cat].total++;
          if (todo.completed) {
            categoryStats[cat].completed++;
          }
        });
      }
    });

    // 긴급한 할 일 추출 (high priority이고 미완료)
    const urgentTasks = todos
      .filter((todo) => todo.priority === "high" && !todo.completed)
      .map((todo) => todo.title);

    // 가장 생산적인 시간대 찾기
    const mostProductiveTimeSlot = Object.entries(timeSlots).reduce((a, b) => 
      timeSlots[a[0]] > timeSlots[b[0]] ? a : b
    )[0];

    // 가장 생산적인 요일 찾기
    const mostProductiveDay = Object.entries(dayOfWeekCount).reduce((a, b) => 
      dayOfWeekCount[a[0]] > dayOfWeekCount[b[0]] ? a : b
    )[0];

    // Gemini API를 사용하여 분석
    let result;
    try {
      result = await generateObject({
        model: google("gemini-2.5-flash"),
        schema: TodoAnalysisSchema,
        prompt: `다음 할 일 목록을 심층 분석하여 종합적인 인사이트와 실행 가능한 추천을 제공해주세요. 반드시 JSON 형식으로 응답해야 합니다.

=== 분석 기간 ===
${period === "today" ? "오늘" : "이번 주"} (현재 날짜: ${todayStr})

=== 할 일 목록 ===
${JSON.stringify(todos, null, 2)}

=== 상세 통계 ===
[완료율 분석]
- 총 할 일: ${totalCount}개
- 완료된 할 일: ${completedCount}개
- 전체 완료율: ${completionRate.toFixed(1)}%
- 높은 우선순위 완료율: ${highCompletionRate.toFixed(1)}% (${highCompletedCount}/${highPriorityCount}개)
- 보통 우선순위 완료율: ${mediumCompletionRate.toFixed(1)}% (${mediumCompletedCount}/${mediumPriorityCount}개)
- 낮은 우선순위 완료율: ${lowCompletionRate.toFixed(1)}% (${lowCompletedCount}/${lowPriorityCount}개)

[우선순위 분포]
- 높은 우선순위: ${highPriorityCount}개
- 보통 우선순위: ${mediumPriorityCount}개
- 낮은 우선순위: ${lowPriorityCount}개

[시간 관리 분석]
- 마감일 준수율: ${onTimeRate.toFixed(1)}% (${onTimeCount}개 준수)
- 연기된 할 일: ${delayedCount}개
${delayedTasks.length > 0 ? `- 연기된 작업 예시: ${delayedTasks.slice(0, 3).join(", ")}` : ""}

[시간대별 집중도]
- 아침 (6-9시): ${timeSlots.아침}개
- 오전 (9-12시): ${timeSlots.오전}개
- 오후 (12-18시): ${timeSlots.오후}개
- 저녁 (18-24시): ${timeSlots.저녁}개
- 가장 집중된 시간대: ${mostProductiveTimeSlot}

[요일별 분포]
${Object.entries(dayOfWeekCount).map(([day, count]) => `- ${day}: ${count}개`).join("\n")}
- 가장 많은 할 일이 있는 요일: ${mostProductiveDay}

[카테고리별 통계]
${Object.entries(categoryStats).map(([cat, stats]) => 
  `- ${cat}: ${stats.completed}/${stats.total}개 완료 (${stats.total > 0 ? ((stats.completed / stats.total) * 100).toFixed(1) : 0}%)`
).join("\n")}

=== 분석 요구사항 ===

1. summary (요약)
   ${period === "today" 
     ? "- 오늘의 집중도와 남은 할 일의 우선순위를 포함한 당일 요약"
     : "- 주간 완료율, 패턴 분석, 다음 주 계획 제안을 포함한 주간 요약"
   }
   - 완료율과 총 개수를 자연스럽게 포함
   - 긍정적인 톤으로 작성 (예: "총 8개의 할 일 중 5개를 완료하셨어요! (62.5%)")

2. urgentTasks (긴급한 할 일)
   - 높은 우선순위이고 미완료인 항목의 제목만 리스트로 제공
   - ${urgentTasks.length > 0 ? `현재 ${urgentTasks.length}개 발견됨` : "없음"}

3. insights (인사이트) - 다음 항목들을 포함하되, 자연스러운 한국어 문장으로 작성:
   
   [완료율 분석]
   - 우선순위별 완료 패턴 분석 (어떤 우선순위에서 완료율이 높은지/낮은지)
   - 카테고리별 완료 패턴 (어떤 카테고리에서 생산성이 높은지)
   ${period === "week" ? "- 주간 완료율 추이 분석 (주 초반/중반/후반 비교)" : ""}
   
   [시간 관리 분석]
   - 마감일 준수율 평가 및 개선점
   - 연기된 할 일의 패턴 파악 (어떤 유형의 작업이 자주 연기되는지)
   - 시간대별 업무 집중도 분석 (어느 시간대에 할 일이 집중되어 있는지)
   
   [생산성 패턴]
   - 가장 생산적인 요일과 시간대 도출
   - 자주 미루는 작업 유형 식별 (우선순위, 카테고리, 시간대 관점)
   - 완료하기 쉬운 작업의 공통 특징 도출 (빠르게 완료된 작업들의 패턴)
   
   [긍정적인 피드백]
   - 사용자가 잘하고 있는 부분 강조 (예: "높은 우선순위 작업을 꾸준히 완료하고 계시네요!")
   - 개선점을 격려하는 긍정적 톤으로 제시
   - 동기부여 메시지 포함
   
   각 인사이트는 1-2문장으로 간결하게, 총 4-6개의 인사이트를 제공하세요.

4. recommendations (실행 가능한 추천) - 다음을 포함:
   - 구체적인 시간 관리 팁 (예: "오후 시간대에 할 일이 집중되어 있으니, 아침 시간을 활용해보세요")
   - 우선순위 조정 및 일정 재배치 제안 (예: "높은 우선순위 작업을 오전 시간에 배치하면 완료율이 높아질 수 있어요")
   - 업무 과부하를 줄이는 분산 전략 (예: "할 일을 요일별로 고르게 분산하면 부담이 줄어듭니다")
   - 즉시 실행 가능한 구체적인 액션 아이템
   - 총 3-4개의 추천을 제공하세요

=== 작성 규칙 ===
- 모든 내용은 자연스럽고 친근한 한국어 문장으로 작성
- 격려와 긍정적인 톤 유지
- 구체적이고 실행 가능한 내용으로 작성
- 사용자가 바로 이해하고 실천할 수 있도록 명확하게 표현
- ${period === "today" ? "오늘의 요약은 당일 집중도와 남은 할 일 우선순위에 초점" : "이번 주 요약은 주간 패턴 분석과 다음 주 계획 제안에 초점"}
- 통계 수치를 자연스럽게 문장에 녹여서 작성

위 요구사항을 모두 반영하여 JSON 형식으로 응답해주세요.`,
      });
    } catch (aiError: unknown) {
      console.error("AI 분석 오류:", aiError);

      // API 호출 한도 초과 (429)
      if (aiError instanceof Error) {
        if (
          aiError.message.includes("429") ||
          aiError.message.includes("quota") ||
          aiError.message.includes("rate limit") ||
          aiError.message.includes("RESOURCE_EXHAUSTED")
        ) {
          return NextResponse.json(
            { error: "AI 서비스 사용 한도를 초과했습니다. 잠시 후 다시 시도해주세요." },
            { status: 429 }
          );
        }

        // API 키 오류
        if (aiError.message.includes("API key") || aiError.message.includes("401")) {
          return NextResponse.json(
            { error: "AI 서비스 인증에 실패했습니다. 관리자에게 문의해주세요." },
            { status: 500 }
          );
        }

        // 네트워크 오류
        if (aiError.message.includes("fetch") || aiError.message.includes("network")) {
          return NextResponse.json(
            { error: "네트워크 오류가 발생했습니다. 인터넷 연결을 확인하고 다시 시도해주세요." },
            { status: 500 }
          );
        }
      }

      // 기타 AI 처리 실패
      return NextResponse.json(
        { error: "AI가 할 일을 분석하는 중 오류가 발생했습니다. 다시 시도해주세요." },
        { status: 500 }
      );
    }

    const analysisData = result.object;

    // 응답 반환
    return NextResponse.json({
      success: true,
      data: analysisData,
    });
  } catch (error) {
    console.error("할 일 분석 오류:", error);

    // 예상치 못한 오류
    return NextResponse.json(
      { error: "서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요." },
      { status: 500 }
    );
  }
}
