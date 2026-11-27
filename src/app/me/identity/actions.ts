"use server";

import { finishIdentity, type FinishResult } from "@/lib/identity/finish";
import { identityConfig, identityEnabled, newAttempt } from "@/lib/identity/server";
import { allow, TOO_MANY } from "@/lib/security";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUserId } from "@/lib/supabase/server";

// 휴대폰 본인인증 (2026-11-27 사용자 결정: 소개받기 전 필수). 흐름은 src/lib/identity/server.ts 위 주석.

export type StartResult =
  | { ok: true; id: string; storeId: string; channelKey: string }
  | { ok: false; error: string };

/** 인증을 시작한다: 인증 번호를 만들고 브라우저가 포트원 SDK에 넘길 값을 돌려준다 */
export async function startIdentityVerification(): Promise<StartResult> {
  const userId = await getUserId();
  if (!userId) return { ok: false, error: "로그인이 풀렸어요. 다시 로그인해주세요." };
  const config = identityConfig();
  if (!config || !identityEnabled()) return { ok: false, error: "본인인증이 아직 준비되지 않았어요. 잠시 후 다시 시도해주세요." };
  // 업체에 건당 비용이 들고 통신사 쪽에도 부담이 가므로 넉넉하지만 분명한 상한을 둔다
  if (!(await allow(`identity:${userId}`, 10, 3600))) return { ok: false, error: TOO_MANY };

  const admin = createAdminClient();
  const id = await newAttempt(admin, userId);
  if (!id) return { ok: false, error: "인증을 시작하지 못했어요. 다시 시도해주세요." };
  return { ok: true, id, storeId: config.storeId, channelKey: config.channelKey };
}

/**
 * 인증을 마무리한다 (팝업으로 돌아온 경우. 화면이 넘어갔다 돌아오면 `/me/identity/done`이 받는다).
 * 실제 처리는 공통 모듈 `@/lib/identity/finish`.
 */
export async function finishIdentityVerification(attemptId: unknown): Promise<FinishResult> {
  const userId = await getUserId();
  if (!userId) return { ok: false, error: "로그인이 풀렸어요. 다시 로그인해주세요." };
  if (typeof attemptId !== "string" || !attemptId) return { ok: false, error: "잘못된 요청이에요." };
  if (!(await allow(`identity-finish:${userId}`, 20, 3600))) return { ok: false, error: TOO_MANY };
  return finishIdentity(userId, attemptId);
}
