-- 연락처에서 카카오톡을 뺀다 (2026-11-27 사용자 결정).
-- 한결은 전화번호 대신 인스타 계정을 주고받고, 그 계정이 본인 것인지 인스타 DM 코드로 확인한다.
-- 카카오톡만 넣으면 확인할 방법이 없어 '인증 필수'에 구멍이 생기므로 아예 받지 않는다.
-- 저장돼 있던 카카오톡 ID는 더 쓰지 않으므로 지운다(개인정보 최소 보유).
-- 다시 실행해도 안전하다.

-- 인스타 아이디가 없는 행은 없어야 한다. 혹시 있으면(카카오톡만 넣은 회원) 연락처를 비워
-- 매칭 준비 목록에 '인스타그램 아이디'가 다시 뜨게 한다
delete from public.contacts where instagram is null or instagram = '';

alter table public.contacts drop constraint if exists contacts_check;
alter table public.contacts drop column if exists kakao;
alter table public.contacts alter column instagram set not null;
