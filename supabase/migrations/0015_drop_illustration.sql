-- 그림 프로필 기능 삭제 (2026-11-27 사용자 결정)
--
-- 왜: 사진을 추천 시점부터 공개하게 되면서(같은 날 결정) 그림은 '사진이 없을 때만' 보이는데,
-- 매칭 준비 단계에 사진 2장이 필수라 후보 풀에 있는 사람은 모두 사진이 있다. 즉 추천 카드에
-- 그림이 뜰 일이 없어졌다. 필수 동의만 남아 있어서 전부 지운다.
-- 다시 실행해도 안전하다.

drop table if exists public.illustrations;

-- 동의 항목 (검사 조건을 좁히기 전에 해당 행을 먼저 지운다)
delete from public.consents where kind = 'illustration';
alter table public.consents drop constraint if exists consents_kind_check;
alter table public.consents add constraint consents_kind_check
  check (kind in ('religion', 'photo_overseas', 'love_report', 'single'));

-- 그림 파일은 여기서 지울 수 없다: Supabase가 storage 테이블 직접 삭제를 막는다
-- (ERROR 42501 "Direct deletion from storage tables is not allowed").
-- Storage 화면에서 'photos' 버킷의 '<회원id>/illust-<그림id>.webp' 파일을 지운다.
-- 회원 사진에는 'illust-' 접두사가 없으므로 그 조건으로 찾으면 회원 사진은 건드리지 않는다.
