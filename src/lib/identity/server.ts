import "server-only";
import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { identityKey } from "@/lib/crypto";
import { hashIdentity } from "@/lib/safety/identity";
import { checkVerified, type VerifiedCustomer } from "./rules";

// 휴대폰 본인인증: 포트원(PortOne) V2를 거쳐 다날·KCP·KG이니시스 중 한 채널로 인증한다.
// 흐름: ① 서버가 인증 번호(identityVerificationId)를 만들어 주인을 기록 → ② 브라우저가 포트원 SDK로
// 인증하고 돌아옴 → ③ 서버가 포트원 REST API로 결과를 받아 확인하고 해시만 저장.
//
// CI 원문·이름·전화번호·생년월일은 저장하지 않는다. ②에서 받아 ③에서 쓰고 버린다.

const API = "https://api.portone.io";

/** 브라우저에 넘겨야 하는 값. 둘 중 하나라도 없으면 아직 설정되지 않은 것이다 */
export type IdentityConfig = { storeId: string; channelKey: string };

export function identityConfig(): IdentityConfig | null {
  const storeId = process.env.NEXT_PUBLIC_PORTONE_STORE_ID?.trim();
  const channelKey = process.env.NEXT_PUBLIC_PORTONE_IDENTITY_CHANNEL_KEY?.trim();
  return storeId && channelKey ? { storeId, channelKey } : null;
}

function apiSecret(): string | null {
  return process.env.PORTONE_API_SECRET?.trim() || null;
}

/** 본인인증을 쓸 수 있는 설정인지 (업체 계약·키가 들어오기 전에는 false) */
export function identityEnabled(): boolean {
  return Boolean(identityConfig() && apiSecret());
}

type Admin = SupabaseClient;

/** 인증 번호를 만들고 주인을 기록한다. 남의 번호를 들고 와 '내 인증'이라 주장하지 못하게 */
export async function newAttempt(admin: Admin, userId: string): Promise<string | null> {
  const id = `hg_${randomBytes(16).toString("base64url")}`;
  const { error } = await admin.from("identity_attempts").insert({ id, user_id: userId });
  if (error) {
    console.error("[identity] attempt insert failed", error);
    return null;
  }
  return id;
}

async function finishAttempt(admin: Admin, id: string, status: "verified" | "failed", error?: string): Promise<void> {
  await admin
    .from("identity_attempts")
    .update({ status, error: error?.slice(0, 200) ?? null, completed_at: new Date().toISOString() })
    .eq("id", id);
}

type PortOneResult = { status?: string; verifiedCustomer?: VerifiedCustomer };

/** 포트원에서 인증 결과를 받아온다 */
async function fetchResult(id: string): Promise<PortOneResult | null> {
  const secret = apiSecret();
  if (!secret) return null;
  try {
    const res = await fetch(`${API}/identity-verifications/${encodeURIComponent(id)}`, {
      headers: { Authorization: `PortOne ${secret}` },
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("[identity] portone returned", res.status);
      return null;
    }
    return (await res.json()) as PortOneResult;
  } catch (e) {
    console.error("[identity] portone fetch failed", e);
    return null;
  }
}

export type CompleteResult =
  | { ok: true; birthYear: number; gender: "male" | "female"; ci: string }
  | { ok: false; error: string };

const TAKEN = "이미 다른 계정에서 인증한 번호예요. 한 사람은 한 계정만 쓸 수 있어요.";

/**
 * 인증을 마무리한다: 번호의 주인을 확인하고, 포트원에서 결과를 받아 검사하고, 해시만 저장한다.
 * CI는 돌려주되(부른 쪽이 그 자리에서 재가입 제한에 넘긴다) 저장하지 않는다.
 */
export async function completeAttempt(admin: Admin, userId: string, id: string): Promise<CompleteResult> {
  const { data: attempt } = await admin.from("identity_attempts").select("user_id, status").eq("id", id).maybeSingle();
  if (!attempt) return { ok: false, error: "인증 기록을 찾을 수 없어요. 다시 시도해주세요." };
  if (attempt.user_id !== userId) return { ok: false, error: "인증 기록을 찾을 수 없어요. 다시 시도해주세요." };

  const result = await fetchResult(id);
  if (!result) {
    await finishAttempt(admin, id, "failed", "결과를 받지 못함");
    return { ok: false, error: "인증 결과를 받지 못했어요. 잠시 후 다시 시도해주세요." };
  }
  if (result.status !== "VERIFIED") {
    await finishAttempt(admin, id, "failed", `status=${result.status}`);
    return { ok: false, error: "인증이 끝나지 않았어요. 다시 시도해주세요." };
  }

  const checked = checkVerified(result.verifiedCustomer ?? {}, new Date());
  if (!checked.ok) {
    await finishAttempt(admin, id, "failed", checked.error);
    return { ok: false, error: checked.error };
  }

  const ciHash = hashIdentity(identityKey(), { kind: "ci", value: checked.ci });
  if (!ciHash) {
    await finishAttempt(admin, id, "failed", "ci 해시 실패");
    return { ok: false, error: "인증 결과가 모자라요. 운영자에게 알려주세요." };
  }

  const { error } = await admin.from("identity_verifications").upsert({
    user_id: userId,
    ci_hash: ciHash,
    birth_year: checked.birthYear,
    gender: checked.gender,
    foreigner: checked.foreigner,
    verified_at: new Date().toISOString(),
  });
  if (error) {
    // 한 사람(CI)은 한 계정만. unique 충돌이면 다른 계정에서 이미 인증한 사람이다
    const taken = error.code === "23505";
    await finishAttempt(admin, id, "failed", taken ? "다른 계정에서 인증됨" : error.message);
    return { ok: false, error: taken ? TAKEN : "저장하지 못했어요. 다시 시도해주세요." };
  }

  await finishAttempt(admin, id, "verified");
  return { ok: true, birthYear: checked.birthYear, gender: checked.gender, ci: checked.ci };
}

/** 내 인증 상태 (본인인증 화면·내 정보) */
export async function myIdentity(
  admin: Admin,
  userId: string,
): Promise<{ birthYear: number; gender: string; verifiedAt: string } | null> {
  const { data } = await admin
    .from("identity_verifications")
    .select("birth_year, gender, verified_at")
    .eq("user_id", userId)
    .maybeSingle();
  return data ? { birthYear: data.birth_year, gender: data.gender, verifiedAt: data.verified_at } : null;
}

/** 저장해 둔 CI 해시 (재가입 제한이 신원 목록에 넣는다) */
export async function ciHashOf(admin: Admin, userId: string): Promise<string | null> {
  const { data } = await admin.from("identity_verifications").select("ci_hash").eq("user_id", userId).maybeSingle();
  return data?.ci_hash ?? null;
}

/** 크론: 끝나지 않은 인증 시도는 하루 뒤 지운다 */
export async function purgeIdentityAttempts(admin: Admin): Promise<number> {
  const day = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await admin.from("identity_attempts").delete({ count: "exact" }).lt("created_at", day);
  return count ?? 0;
}
