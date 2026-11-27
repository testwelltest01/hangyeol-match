-- 휴대폰 본인인증 (2026-11-27 사용자 결정: 소개받기 전 필수)
-- 포트원(PortOne) V2를 거쳐 다날·KCP·KG이니시스 중 한 채널로 인증하고, 결과에서 받은
-- CI(연계정보: 같은 사람이면 어느 서비스에서든 같은 값)를 재가입 제한에 쓴다.
--
-- 남기지 않는 것: CI 원문, 이름, 전화번호, 생년월일(연도만 남긴다). 인증 업체에서 받아
-- 그 자리에서 쓰고 버린다. 남기는 건 되돌릴 수 없는 해시와 연도·성별뿐이다.
-- 다시 실행해도 안전하다.

create table if not exists public.identity_verifications (
  user_id uuid primary key references auth.users (id) on delete cascade,
  ci_hash text not null,                       -- HMAC-SHA256(base64url). identity_bans와 같은 꼴·같은 키
  birth_year int not null,
  gender text not null check (gender in ('male', 'female')),
  foreigner boolean not null default false,
  verified_at timestamptz not null default now()
);
-- 한 사람(CI)은 한 계정만. 두 번째 계정으로 인증하려 하면 막힌다
create unique index if not exists identity_verifications_ci on public.identity_verifications (ci_hash);

-- 인증 시도. 포트원에 넘기는 identityVerificationId를 미리 만들어 두고 주인을 기록해서,
-- 남의 인증 번호를 들고 와 '내 인증'이라고 주장하지 못하게 한다
create table if not exists public.identity_attempts (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'verified', 'failed')),
  error text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists identity_attempts_user on public.identity_attempts (user_id, created_at desc);

-- 서버만 쓴다 (정책 없음 + 권한 회수)
alter table public.identity_verifications enable row level security;
alter table public.identity_attempts enable row level security;
revoke all on public.identity_verifications from anon, authenticated;
revoke all on public.identity_attempts from anon, authenticated;
