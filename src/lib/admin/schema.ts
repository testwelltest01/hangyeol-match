import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

// 마이그레이션이 운영 DB에 적용됐는지 확인한다.
//
// 왜 있나: SQL 파일은 사용자가 Supabase SQL Editor에서 직접 실행하는데, 2026-11-27에
// `0010_safety.sql`이 한 달 가까이 실행되지 않은 채로 있었던 게 '혼인 중이 아님 확인' 버튼이
// 저장에 실패하면서 드러났다. 그동안 재가입 제한도 조용히 돌지 않고 있었다.
// 코드는 테이블이 있다고 믿고 돌기 때문에, 빠진 걸 화면에서 바로 보이게 한다.
//
// 새 마이그레이션을 더하면 여기에 확인할 자리를 한 줄 더한다.
// **열 이름은 실제 스키마에서 확인하고 적을 것**: 틀리게 적으면 멀쩡한 마이그레이션이 빠졌다고
// 뜬다(2026-11-27에 love_scene_images의 'scene'을 'situation'으로 적어 잘못된 경보가 떴다).
// 잘못된 경보는 이 안내를 믿지 못하게 만들어서, 빠뜨리는 것만큼 나쁘다.

type Probe = { file: string; what: string; table: string; column: string };

const PROBES: Probe[] = [
  { file: "0002_love_report.sql", what: "연애 상황 보고서", table: "love_reports", column: "report" },
  { file: "0003_love_retest.sql", what: "다시 검사", table: "love_reports", column: "answers" },
  { file: "0004_love_guest.sql", what: "가입 전 비회원 검사", table: "love_reports", column: "guest_hash" },
  { file: "0005_love_scenes.sql", what: "장면 사진", table: "love_scene_images", column: "scene" },
  { file: "0006_love_share.sql", what: "보고서 공유 링크", table: "love_shares", column: "token" },
  { file: "0007_api_usage.sql", what: "API 사용량 기록", table: "api_usage", column: "purpose" },
  { file: "0008_instagram_verify.sql", what: "인스타 인증", table: "instagram_verifications", column: "ig_user_id" },
  { file: "0009_interest_no_response.sql", what: "받은 관심 응답 없음", table: "reactions", column: "no_response" },
  { file: "0010_safety.sql", what: "재가입 제한", table: "identity_bans", column: "hash" },
  { file: "0011_photo_optional_feedback.sql", what: "사진 피드백 선택", table: "photos", column: "feedback" },
  { file: "0013_contact_instagram_only.sql", what: "연락처 인스타만", table: "contacts", column: "instagram" },
  { file: "0014_identity_verify.sql", what: "휴대폰 본인인증", table: "identity_verifications", column: "ci_hash" },
  // 0015는 지우는 마이그레이션이라 '있는지'로는 확인할 수 없다. 여기서 확인하지 않는다
];

export type MissingMigration = { file: string; what: string };

/** 적용되지 않은 마이그레이션. 비어 있으면 다 적용된 것이다 */
export async function missingMigrations(admin: SupabaseClient): Promise<MissingMigration[]> {
  const checks = await Promise.all(
    PROBES.map(async (p) => {
      // 행은 필요 없고 테이블·열이 있는지만 본다
      const { error } = await admin.from(p.table).select(p.column).limit(0);
      return error ? { file: p.file, what: p.what } : null;
    }),
  );
  return checks.filter((c): c is MissingMigration => c !== null);
}
