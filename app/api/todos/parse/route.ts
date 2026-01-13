import { google } from "@ai-sdk/google";
import { generateObject } from "ai";
import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";

/**
 * 자연어 입력을 구조화된 할 일 데이터로 변환하는 API Route
 * Gemini API (gemini-2.5-flash)를 사용하여 자연어를 파싱합니다.
 */

// 응답 스키마 정의
const TodoParseSchema = z.object({
  title: z.string().describe("할 일의 제목 (간결하고 명확하게)"),
  description: z.string().optional().describe("할 일에 대한 자세한 설명 (선택사항)"),
  due_date: z.string().describe("마감일 (YYYY-MM-DD 형식, 오늘 이후의 날짜)"),
  due_time: z.string().describe("마감 시간 (HH:mm 형식, 24시간 형식)"),
  priority: z.enum(["high", "medium", "low"]).describe("우선순위 (high: 긴급/중요, medium: 보통, low: 낮음)"),
  category: z.string().describe("카테고리 (업무, 개인, 학습 중 하나 또는 적절한 카테고리명)"),
});

export type TodoParseResponse = z.infer<typeof TodoParseSchema>;

/**
 * 입력 텍스트 전처리 함수
 */
function preprocessInput(text: string): string {
  // 앞뒤 공백 제거
  let processed = text.trim();
  
  // 연속된 공백을 하나로 통합
  processed = processed.replace(/\s+/g, " ");
  
  // 대소문자 정규화 (한국어는 영향 없지만 영어 처리)
  // 한국어는 그대로 유지
  
  return processed;
}

/**
 * 입력 검증 함수
 */
function validateInput(text: string): { valid: boolean; error?: string } {
  // 빈 문자열 체크
  if (!text || text.trim().length === 0) {
    return { valid: false, error: "입력 텍스트가 필요합니다." };
  }

  // 최소 길이 제한 (2자)
  if (text.trim().length < 2) {
    return { valid: false, error: "입력은 최소 2자 이상이어야 합니다." };
  }

  // 최대 길이 제한 (500자)
  if (text.length > 500) {
    return { valid: false, error: "입력은 최대 500자까지 가능합니다." };
  }

  // 특수 문자나 이모지 체크 (경고만, 차단하지 않음)
  // 이모지와 특수 문자는 허용하되, 너무 많은 경우 경고
  const emojiRegex = /[\u{1F300}-\u{1F9FF}]/gu;
  const emojiCount = (text.match(emojiRegex) || []).length;
  if (emojiCount > 10) {
    return { valid: false, error: "이모지가 너무 많습니다. 텍스트를 중심으로 입력해주세요." };
  }

  return { valid: true };
}

/**
 * 후처리 함수: 생성된 데이터 검증 및 보정
 */
function postprocessData(
  parsedData: TodoParseResponse,
  koreaTime: Date,
  todayStr: string
): TodoParseResponse {
  // 제목 길이 조정
  if (!parsedData.title || parsedData.title.trim().length === 0) {
    parsedData.title = "할 일";
  } else if (parsedData.title.length > 100) {
    // 제목이 너무 긴 경우 자르기
    parsedData.title = parsedData.title.substring(0, 100).trim();
  } else if (parsedData.title.trim().length < 2) {
    // 제목이 너무 짧은 경우 기본값
    parsedData.title = "할 일";
  } else {
    parsedData.title = parsedData.title.trim();
  }

  // 설명 필드 처리
  if (parsedData.description) {
    if (parsedData.description.length > 500) {
      parsedData.description = parsedData.description.substring(0, 500).trim();
    } else {
      parsedData.description = parsedData.description.trim();
    }
  }

  // 날짜 유효성 검증 및 보정
  const dueDate = new Date(`${parsedData.due_date}T${parsedData.due_time}`);
  if (isNaN(dueDate.getTime())) {
    // 잘못된 날짜인 경우 오늘로부터 7일 후로 설정
    const defaultDate = new Date(koreaTime);
    defaultDate.setDate(defaultDate.getDate() + 7);
    parsedData.due_date = defaultDate.toISOString().split("T")[0];
    parsedData.due_time = "09:00";
  } else {
    // 날짜가 과거인 경우 오늘로 변경
    if (dueDate < koreaTime) {
      parsedData.due_date = todayStr;
    }
  }

  // 시간 형식 검증 (HH:mm)
  const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
  if (!timeRegex.test(parsedData.due_time)) {
    parsedData.due_time = "09:00";
  }

  // 우선순위 기본값 설정
  if (!parsedData.priority || !["high", "medium", "low"].includes(parsedData.priority)) {
    parsedData.priority = "medium";
  }

  // 카테고리 기본값 설정
  if (!parsedData.category || parsedData.category.trim().length === 0) {
    parsedData.category = "개인";
  } else {
    parsedData.category = parsedData.category.trim();
  }

  return parsedData;
}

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

    const { text } = body;

    // 입력 검증
    const validation = validateInput(text);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      );
    }

    // 입력 전처리
    const processedText = preprocessInput(text);

    // 현재 날짜/시간 정보 생성 (한국 시간 기준)
    const now = new Date();
    const koreaTime = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Seoul" }));
    const todayStr = koreaTime.toISOString().split("T")[0]; // YYYY-MM-DD
    const currentHour = koreaTime.getHours();
    const currentMinute = koreaTime.getMinutes();
    const currentDayOfWeek = koreaTime.getDay(); // 0(일요일) ~ 6(토요일)
    
    // 요일 이름 배열
    const dayNames = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
    const currentDayName = dayNames[currentDayOfWeek];
    
    // 다음 주 월요일 계산
    const nextMonday = new Date(koreaTime);
    const daysUntilNextMonday = (8 - currentDayOfWeek) % 7 || 7;
    nextMonday.setDate(nextMonday.getDate() + daysUntilNextMonday);
    const nextMondayStr = nextMonday.toISOString().split("T")[0];
    
    // 이번 주 금요일 계산
    const thisFriday = new Date(koreaTime);
    const daysUntilFriday = (5 - currentDayOfWeek + 7) % 7 || 7;
    thisFriday.setDate(thisFriday.getDate() + daysUntilFriday);
    const thisFridayStr = thisFriday.toISOString().split("T")[0];

    // Gemini API를 사용하여 자연어 파싱
    let result;
    try {
      result = await generateObject({
        model: google("gemini-2.5-flash"),
        schema: TodoParseSchema,
        prompt: `다음 자연어 입력을 구조화된 할 일 데이터로 변환해주세요. 반드시 JSON 형식으로 응답해야 합니다.

입력: "${processedText}"

=== 필수 규칙 ===

1. 입력 검증
   - 입력이 의미없는 문자열(예: "asdf1234", "test", "12345" 등)인 경우, 제목을 "잘못된 입력입니다."로 설정하고 나머지 필드는 기본값 사용
   - 의미있는 할 일인지 판단: 동사, 명사, 날짜/시간 표현, 업무 관련 키워드가 포함되어야 함
   - 단순히 무작위 문자나 숫자만 있는 경우 의미없는 입력으로 판단

2. 대소문자 변환 규칙
   - 영어 단어는 모두 소문자로 변환 (예: "MEETING tomorrow" → "meeting tomorrow")
   - 한국어는 그대로 유지
   - 제목의 첫 글자만 대문자로 유지할 수 있으나, 일반적으로 소문자로 통일

3. 날짜 처리 규칙 (due_date: YYYY-MM-DD 형식)
   - "오늘" → ${todayStr} (현재 날짜)
   - "내일" → ${new Date(koreaTime.getTime() + 24 * 60 * 60 * 1000).toISOString().split("T")[0]} (현재 날짜 + 1일)
   - "모레" → ${new Date(koreaTime.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]} (현재 날짜 + 2일)
   - "어제", "작년", "지난 주" 등 과거 날짜 표현 → ${todayStr} (현재 날짜로 대체)
   - "이번 주 금요일" → ${thisFridayStr} (가장 가까운 금요일)
   - "다음 주 월요일" → ${nextMondayStr} (다음 주의 월요일)
   - 날짜가 명시되지 않은 경우: 오늘로부터 7일 후 (${new Date(koreaTime.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]})
   - 현재 날짜: ${todayStr} (${currentDayName})

2. 시간 처리 규칙 (due_time: HH:mm 형식, 24시간제)
   - "아침" → 09:00
   - "점심" → 12:00
   - "오후" → 14:00
   - "저녁" → 18:00
   - "밤" → 21:00
   - 구체적인 시간이 명시된 경우: "오후 3시" → 15:00, "오전 9시" → 09:00
   - 시간이 명시되지 않은 경우: 기본값 09:00 사용

3. 우선순위 판단 규칙 (priority: "high" | "medium" | "low")
   - "high": 다음 키워드가 포함된 경우 → "급하게", "중요한", "빨리", "꼭", "반드시", "긴급", "즉시", "필수"
   - "medium": "보통", "적당히" 키워드가 있거나 키워드가 없는 경우
   - "low": 다음 키워드가 포함된 경우 → "여유롭게", "천천히", "언젠가"

4. 카테고리 분류 규칙 (category: 문자열)
   - "업무": "회의", "보고서", "프로젝트", "업무" 키워드 포함
   - "개인": "쇼핑", "친구", "가족", "개인" 키워드 포함
   - "건강": "운동", "병원", "건강", "요가" 키워드 포함
   - "학습": "공부", "책", "강의", "학습" 키워드 포함
   - 여러 키워드가 포함된 경우 가장 많이 언급된 카테고리 선택
   - 명확하지 않은 경우 가장 적절한 카테고리 선택

5. 출력 형식
   - 반드시 JSON 형식으로 응답
   - 모든 필드는 스키마에 정의된 형식을 정확히 준수
   - title: 문자열 (30자 이내 권장)
   - description: 문자열 또는 생략 (500자 이내, 선택사항)
   - due_date: YYYY-MM-DD 형식 (예: "2026-01-16")
   - due_time: HH:mm 형식 (예: "15:00")
   - priority: "high", "medium", "low" 중 하나
   - category: 문자열 (위 규칙에 따라 분류)

현재 날짜: ${todayStr} (${currentDayName})
현재 시간: ${String(currentHour).padStart(2, "0")}:${String(currentMinute).padStart(2, "0")}

한국어 입력을 정확히 이해하고, 위 규칙을 엄격히 준수하여 JSON 형식으로 응답해주세요.`,
      });
    } catch (aiError: unknown) {
      console.error("AI 처리 오류:", aiError);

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
        { error: "AI가 할 일을 분석하는 중 오류가 발생했습니다. 입력을 확인하고 다시 시도해주세요." },
        { status: 500 }
      );
    }

    const parsedData = result.object;

    // 후처리: 데이터 검증 및 보정
    const finalData = postprocessData(parsedData, koreaTime, todayStr);

    // 응답 반환
    return NextResponse.json({
      success: true,
      data: finalData,
    });
  } catch (error) {
    console.error("할 일 파싱 오류:", error);

    // 예상치 못한 오류
    return NextResponse.json(
      { error: "서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요." },
      { status: 500 }
    );
  }
}
