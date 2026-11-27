-- 사진 AI 피드백을 선택으로 (2026-11-27 사용자 결정)
-- AI 확인이 실패해도 사진을 등록할 수 있어야 해서, 피드백과 내부 점수를 비워둘 수 있게 한다.
-- 그 전에는 OpenAI 장애가 나면 새 회원이 사진을 못 올려 매칭에 들어오지 못했다.
-- Supabase SQL Editor에서 한 번 실행. 다시 실행해도 안전하다.

alter table public.photos alter column feedback drop not null;
alter table public.photos alter column internal drop not null;
