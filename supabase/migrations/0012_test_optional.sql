-- 긴 검사(결 검사)를 선택으로 돌림 (2026-11-27 사용자 결정).
-- test_scores.scores(jsonb)에 detailed 칸이 생겼다. 스키마 변경은 없고 기존 행만 채운다.
-- 지금까지는 68문항을 다 해야 점수가 저장됐으므로 기존 행은 모두 detailed = true다.
-- 다시 실행해도 안전하다 (detailed 칸이 없는 행만 고친다).

update public.test_scores
set scores = jsonb_set(scores, '{detailed}', 'true'::jsonb)
where not (scores ? 'detailed');
