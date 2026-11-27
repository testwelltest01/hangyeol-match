import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Improvement, UserView } from "@/lib/photo/feedback";
import type { Filters, Gender, Religion } from "@/lib/match/filters";
import { identityEnabled } from "@/lib/identity/server";
import { REJOIN_REASON } from "@/lib/safety/rules";

/** feedback은 AI 확인이 실패하면 null이다 (2026-11-27부터 피드백 없이도 등록된다) */
export type PhotoRow = { id: string; slot: "face" | "body"; path: string; feedback: UserView | null; created_at: string };

export type MySetup = {
  userId: string;
  nickname: string;
  gender: Gender;
  birthYear: number;
  matchProfile: {
    region: string;
    height: number;
    intro: string;
    religion: Religion;
    filters: Filters;
    paused: boolean;
  } | null;
  photos: { face: PhotoRow | null; body: PhotoRow | null };
  /** 연락처는 인스타그램 하나다 (2026-11-27 사용자 결정). instagramVerified = 한결 인스타 DM 코드로 그 계정이 본인 것임을 확인함 */
  contact: { instagram: boolean; instagramVerified: boolean } | null;
  /** 휴대폰 본인인증을 마쳤는지 (2026-11-27 사용자 결정: 소개받기 전 필수) */
  identityVerified: boolean;
  /** 본인인증 업체 키가 설정돼 있는지. 없으면 준비 단계에서 빼서 서비스가 멈추지 않게 한다 */
  identityAvailable: boolean;
  /** single = 법적으로 혼인 중이 아님을 확인함 (2026-10-31부터 처음 정보 입력에서 필수, 그 전 회원은 추천 화면 안내에서) */
  consents: { religion: boolean; photoOverseas: boolean; single: boolean };
  suspended: boolean;
  /** 정지 이유가 재가입 제한(정지된 채 탈퇴한 신원으로 다시 가입)인지. 안내 문구가 다르다 */
  rejoinBlocked: boolean;
  /** 친구 평가 수 ('친구가 보는 나') */
  friendCount: number;
};

/** 매칭 준비 상태. 서버에서 로그인 사용자를 확인한 뒤에만 부른다 */
export async function loadMySetup(userId: string): Promise<MySetup | null> {
  const admin = createAdminClient();
  const [profile, mp, photos, contact, consents, flag, friends, igVerified, identity] = await Promise.all([
    admin.from("profiles").select("nickname, gender, birth_year").eq("id", userId).maybeSingle(),
    admin
      .from("match_profiles")
      .select("region, height, intro, religion, filters, paused")
      .eq("user_id", userId)
      .maybeSingle(),
    admin.from("photos").select("id, slot, path, feedback, created_at").eq("user_id", userId).is("replaced_at", null),
    admin.from("contacts").select("instagram").eq("user_id", userId).maybeSingle(),
    admin.from("consents").select("kind").eq("user_id", userId),
    admin.from("user_flags").select("suspended_at, reason").eq("user_id", userId).maybeSingle(),
    admin.from("friend_ratings").select("id", { count: "exact", head: true }).eq("user_id", userId),
    admin.from("instagram_verifications").select("user_id").eq("user_id", userId).maybeSingle(),
    admin.from("identity_verifications").select("user_id").eq("user_id", userId).maybeSingle(),
  ]);
  if (!profile.data) return null;

  const rows = (photos.data ?? []) as PhotoRow[];
  const kinds = new Set((consents.data ?? []).map((c) => c.kind));
  return {
    userId,
    nickname: profile.data.nickname,
    gender: profile.data.gender,
    birthYear: profile.data.birth_year,
    matchProfile: mp.data ? { ...mp.data, filters: mp.data.filters as Filters } : null,
    photos: { face: rows.find((r) => r.slot === "face") ?? null, body: rows.find((r) => r.slot === "body") ?? null },
    contact: contact.data
      ? { instagram: Boolean(contact.data.instagram), instagramVerified: Boolean(igVerified.data) }
      : null,
    identityVerified: Boolean(identity.data),
    identityAvailable: identityEnabled(),
    consents: {
      religion: kinds.has("religion"),
      photoOverseas: kinds.has("photo_overseas"),
      single: kinds.has("single"),
    },
    suspended: Boolean(flag.data?.suspended_at),
    rejoinBlocked: Boolean(flag.data?.suspended_at) && flag.data?.reason === REJOIN_REASON,
    friendCount: friends.count ?? 0,
  };
}

export type SetupStep = { id: "profile" | "filters"; label: string; href: string; done: boolean };

/**
 * 매칭 준비 단계. 두 단계뿐이다 (2026-11-27 사용자 결정: 소개받기 전에 할 일이 많아 보이면 안 된다).
 * - 사진은 '내 정보 입력하기' 안에 들어간다 (화면은 /me/profile → /me/photos로 이어진다)
 * - 인스타그램 아이디는 연락처를 주고받을 때 받는다 (그전에는 쓸 일이 없다)
 * - 휴대폰 본인인증은 목록에 넣지 않는다
 * - 결 검사(68문항)는 선택이라 목록에 없다
 * 친구 평가도 조건이 아니다(평가를 받으면 새로고침 쿠폰).
 */
export function setupSteps(s: MySetup): SetupStep[] {
  const photosDone = Boolean(s.photos.face && s.photos.body);
  return [
    {
      id: "profile",
      label: "내 정보 입력하기",
      // 자기소개를 먼저, 그다음 사진. 한 단계로 보이지만 화면은 둘이다
      href: s.matchProfile ? "/me/photos" : "/me/profile",
      done: Boolean(s.matchProfile) && photosDone,
    },
    { id: "filters", label: "원하는 상대 조건", href: "/me/filters", done: Boolean(s.matchProfile) },
  ];
}


export const isReady = (s: MySetup) => setupSteps(s).every((step) => step.done);

/** 다음으로 채울 단계. 다 채웠으면 null */
export function nextSetupStep(s: MySetup, after?: SetupStep["id"]): SetupStep | null {
  const steps = setupSteps(s);
  const start = after ? steps.findIndex((x) => x.id === after) + 1 : 0;
  return steps.slice(start).find((x) => !x.done) ?? null;
}

/** 다음으로 채울 화면. 다 채웠으면 추천 화면 */
export function nextSetupPath(s: MySetup, after?: SetupStep["id"]): string {
  return nextSetupStep(s, after)?.href ?? "/match";
}

/** 사진 서명 주소 (10분) */
export async function signedPhotoUrls(paths: string[]): Promise<Map<string, string>> {
  if (paths.length === 0) return new Map();
  const admin = createAdminClient();
  const { data } = await admin.storage.from("photos").createSignedUrls(paths, 600);
  const out = new Map<string, string>();
  for (const d of data ?? []) if (d.path && d.signedUrl) out.set(d.path, d.signedUrl);
  return out;
}

export type { Improvement };
