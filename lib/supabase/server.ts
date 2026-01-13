import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * 서버 컴포넌트용 Supabase 클라이언트를 생성합니다.
 *
 * @returns {Promise<ReturnType<typeof createServerClient>>} 서버 컴포넌트용 Supabase 클라이언트
 */
export const createClient = async () => {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // 쿠키 설정은 서버 액션이나 라우트 핸들러에서만 가능합니다.
            // 서버 컴포넌트에서는 읽기만 가능합니다.
          }
        },
      },
    }
  );
};
