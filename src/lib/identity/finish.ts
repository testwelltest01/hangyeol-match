import "server-only";
import { completeAttempt } from "@/lib/identity/server";
import { profileDiff } from "@/lib/identity/rules";
import { loadMySetup, nextSetupPath } from "@/lib/match/me";
import { enforceIdentityBan } from "@/lib/safety/server";
import { createAdminClient } from "@/lib/supabase/admin";

// 인증을 마무리하는 한 군데. 서버 액션(팝업으로 돌아온 경우)과 돌아오는 주소
// `/me/identity/done`(화면이 아예 넘어갔다 돌아온 경우)이 같이 쓴다.

export type FinishResult =
  | { ok: true; next: string; changed: { birthYear: boolean; gender: boolean } }
  | { ok: false; error: string };

export async function finishIdentity(userId: string, attemptId: string): Promise<FinishResult> {
  const admin = createAdminClient();
  const res = await completeAttempt(admin, userId, attemptId);
  if (!res.ok) return res;

  // 프로필의 나이·성별을 인증 결과에 맞춘다 (인증 결과가 사실이다)
  const { data: profile } = await admin.from("profiles").select("birth_year, gender").eq("id", userId).maybeSingle();
  const changed = profileDiff({ birthYear: profile?.birth_year ?? null, gender: profile?.gender ?? null }, res);
  if (changed.birthYear || changed.gender) {
    await admin.from("profiles").update({ birth_year: res.birthYear, gender: res.gender }).eq("id", userId);
  }

  // 정지된 채 탈퇴한 사람이 이메일을 바꿔 다시 가입한 경우를 여기서 막는다 (CI는 바꿀 수 없다)
  await enforceIdentityBan(admin, userId, { extra: [{ kind: "ci", value: res.ci }] }).catch((e) =>
    console.error("[identity] identity ban check failed", e),
  );

  const setup = await loadMySetup(userId);
  return { ok: true, next: setup ? nextSetupPath(setup, "identity") : "/match", changed };
}
