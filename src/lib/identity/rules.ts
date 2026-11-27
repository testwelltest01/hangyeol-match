// 휴대폰 본인인증의 순수 함수 (2026-11-27 사용자 결정: 소개받기 전 필수).
// 테스트할 수 있게 server-only가 아니다. 업체 호출·저장은 server.ts.
//
// 확인하는 것: 그 번호의 실제 명의자가 본인인지. 그 결과로 ① 만 19세 이상인지 ② 프로필의
// 나이·성별이 사실인지 ③ 정지된 채 탈퇴한 사람이 아닌지(CI)를 한 번에 거른다.

/** 한결은 만 19세 이상만 쓴다 (처리방침·가입 동의와 같게) */
export const MIN_AGE = 19;

/** 포트원이 돌려주는 성별 */
export type VerifiedGender = "MALE" | "FEMALE" | "OTHER";

export type VerifiedCustomer = {
  birthDate?: string | null;
  gender?: string | null;
  ci?: string | null;
  isForeigner?: boolean | null;
};

/** 'YYYY-MM-DD' → 연·월·일. 이상한 값이면 null */
export function parseBirthDate(raw: unknown): { year: number; month: number; day: number } | null {
  if (typeof raw !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!m) return null;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  if (year < 1900 || year > new Date().getUTCFullYear()) return null;
  return { year, month, day };
}

/** 만 나이 (생일이 지났는지까지 본다) */
export function ageOn(birth: { year: number; month: number; day: number }, now: Date): number {
  let age = now.getUTCFullYear() - birth.year;
  const monthNow = now.getUTCMonth() + 1;
  if (monthNow < birth.month || (monthNow === birth.month && now.getUTCDate() < birth.day)) age -= 1;
  return age;
}

/** 'male' | 'female'로 맞춘다. 그 밖이면 null (한결은 이성 매칭만이라 둘 중 하나여야 한다) */
export function toGender(raw: unknown): "male" | "female" | null {
  const v = String(raw ?? "").trim().toUpperCase();
  return v === "MALE" ? "male" : v === "FEMALE" ? "female" : null;
}

export type IdentityCheck =
  | { ok: true; birthYear: number; gender: "male" | "female"; ci: string; foreigner: boolean }
  | { ok: false; error: string };

/**
 * 인증 결과가 쓸 수 있는 값인지 확인한다. 업체·계약에 따라 빠지는 칸이 있어서(CI는 계약 설정에 따름)
 * 하나라도 없으면 받지 않는다 — 반쯤 확인된 상태로 두면 재가입 제한이 헛돌기 때문이다.
 */
export function checkVerified(c: VerifiedCustomer, now: Date): IdentityCheck {
  const birth = parseBirthDate(c.birthDate);
  if (!birth) return { ok: false, error: "생년월일을 받지 못했어요. 다시 시도해주세요." };
  const age = ageOn(birth, now);
  if (age < MIN_AGE) return { ok: false, error: `한결은 만 ${MIN_AGE}세 이상만 이용할 수 있어요.` };

  const gender = toGender(c.gender);
  if (!gender) return { ok: false, error: "성별을 받지 못했어요. 다시 시도해주세요." };

  const ci = typeof c.ci === "string" ? c.ci.trim() : "";
  if (!ci) return { ok: false, error: "인증 결과가 모자라요. 운영자에게 알려주세요." };

  return { ok: true, birthYear: birth.year, gender, ci, foreigner: c.isForeigner === true };
}

/**
 * 프로필에 적어 둔 값과 인증 결과가 다른지. 다르면 인증 결과가 사실이므로 프로필을 고친다.
 * 성별이 다르면 추천이 통째로 달라지므로 따로 알린다.
 */
export function profileDiff(
  profile: { birthYear: number | null; gender: string | null },
  verified: { birthYear: number; gender: "male" | "female" },
): { birthYear: boolean; gender: boolean } {
  return {
    birthYear: profile.birthYear !== null && profile.birthYear !== verified.birthYear,
    gender: profile.gender !== null && profile.gender !== verified.gender,
  };
}
