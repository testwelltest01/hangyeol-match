import { DeleteAccount } from "@/app/report/DeleteAccount";
import { Avatar, ListGroup, ListRow, NextStepCard, StatusChip } from "@/components/app-ui";
import {
  IconCamera,
  IconDoc,
  IconGrain,
  IconIdCard,
  IconLink,
  IconLock,
  IconSliders,
} from "@/components/icons";
import { personLine } from "@/components/PersonCard";
import { Notice } from "@/components/ui";
import { isReady, setupSteps, type MySetup } from "@/lib/match/me";
import { suspendedNotice } from "@/lib/match/safety";
import { AppSettings } from "./AppSettings";
import { ScrollToHash } from "@/components/ScrollToHash";
import { PauseToggle } from "./PauseToggle";
import { SignOutButton } from "./SignOutButton";

/**
 * 고칠 수 있는 화면 목록. 매칭 준비 단계(`setupSteps`, 두 줄)와 일부러 나눈다:
 * 준비 단계는 '시작하려면 뭐가 남았나'를 짧게 보여주고, 이 목록은 '어디서 고치나'를 다 보여준다.
 * (준비 단계만 쓰면 '내 정보'가 사진 화면을 가리켜 닉네임·자기소개를 고치러 갈 길이 없어진다)
 */
function editRows(setup: MySetup) {
  const mp = setup.matchProfile;
  return [
    {
      href: "/me/profile",
      icon: <IconIdCard size={20} />,
      label: "내 정보와 자기소개",
      sub: mp ? `${setup.nickname} · ${personLine({ birthYear: setup.birthYear, region: mp.region, height: mp.height })}` : "닉네임·지역·키·자기소개",
      done: Boolean(mp),
    },
    {
      href: "/me/photos",
      icon: <IconCamera size={20} />,
      label: "사진 2장",
      sub: setup.photos.face && setup.photos.body ? "얼굴·전신 2장을 올렸어요" : "얼굴·전신 2장",
      done: Boolean(setup.photos.face && setup.photos.body),
    },
    {
      href: "/me/filters",
      icon: <IconSliders size={20} />,
      label: "원하는 상대 조건",
      sub: mp ? "꼭·되도록 조건을 정했어요" : "나이·지역·키 같은 조건",
      done: Boolean(mp),
    },
    {
      href: "/me/contact",
      icon: <IconLink size={20} />,
      label: "인스타그램 아이디",
      // 연락처는 준비 단계가 아니다. '연락처 전달'을 누를 때 받지만 미리 넣어둘 수도 있다
      sub: setup.contact?.instagram
        ? setup.contact.instagramVerified
          ? "등록 · 인스타 인증"
          : "등록 (인증 전)"
        : "연락처를 주고받을 때 받아요. 미리 넣어둘 수도 있어요",
      done: Boolean(setup.contact?.instagram),
    },
  ];
}

/** 내 정보 화면: 나, 매칭 준비, 매칭 정보 목록, 앱·알림, 매칭 쉬기, 계정 */
export function MeView({ setup, faceUrl }: { setup: MySetup; faceUrl: string | null }) {
  const steps = setupSteps(setup);
  const ready = isReady(setup);
  const paused = Boolean(setup.matchProfile?.paused);
  const line = setup.matchProfile
    ? personLine({ birthYear: setup.birthYear, region: setup.matchProfile.region, height: setup.matchProfile.height })
    : `${String(setup.birthYear).slice(2)}년생`;

  return (
    <div className="space-y-8">
      <section className="flex items-center gap-4">
        <Avatar name={setup.nickname} size={60} src={faceUrl} />
        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-[1.5rem] font-bold leading-tight">{setup.nickname}</h1>
          <p className="mt-0.5 text-[14px] text-muted">{line}</p>
        </div>
        {setup.suspended ? (
          <StatusChip tone="alert">확인 중</StatusChip>
        ) : !ready ? (
          <StatusChip tone="turn">준비 중</StatusChip>
        ) : paused ? (
          <StatusChip tone="wait">쉬는 중</StatusChip>
        ) : (
          <StatusChip tone="done">매칭 중</StatusChip>
        )}
      </section>

      {setup.suspended && <Notice tone="alert">{suspendedNotice(setup.rejoinBlocked)}</Notice>}
      {!ready && <NextStepCard steps={steps} showList={false} />}

      <ListGroup title="매칭 정보" note={ready ? "언제든 고칠 수 있어요. 바꾼 내용은 다음 추천부터 반영돼요." : undefined}>
        {editRows(setup).map((r) => (
          <ListRow
            key={r.href}
            href={r.href}
            icon={r.icon}
            label={r.label}
            sub={r.sub}
            right={r.done ? undefined : <StatusChip tone="turn">채우기</StatusChip>}
          />
        ))}
      </ListGroup>

      <ListGroup title="나를 더 보여주기">
        <ListRow href="/report#extra" icon={<IconGrain size={20} />} label="더 알아보기" sub="짧은 시범 검사로 나를 더 알려요 (선택)" />
      </ListGroup>

      <section id="app" className="scroll-mt-4">
        <ScrollToHash id="app" />
        <h2 className="mb-2 px-1 text-[14px] font-semibold text-ink-soft">앱처럼 쓰기</h2>
        <div className="rounded-2xl bg-surface px-4 py-4 ring-1 ring-line/80">
          <p className="text-[14px] text-muted">홈 화면에 한결을 추가하면 앱처럼 바로 열리고, 알림도 받을 수 있어요.</p>
          <AppSettings />
        </div>
      </section>

      {setup.matchProfile && (
        <section>
          <h2 className="mb-2 px-1 text-[14px] font-semibold text-ink-soft">매칭 쉬기</h2>
          <PauseToggle initial={paused} />
          <p className="mt-2 px-1 text-[13px] leading-relaxed text-muted">
            쉬는 동안에는 새 추천을 받지 않고 다른 사람의 추천에도 나오지 않아요. 이미 연결된 사람은 그대로 보여요.
          </p>
        </section>
      )}

      <ListGroup title="계정">
        <ListRow href="/set-password?mode=change" icon={<IconLock size={20} />} label="비밀번호 바꾸기" />
        <ListRow href="/privacy" icon={<IconDoc size={20} />} label="개인정보처리방침" />
        <SignOutButton />
      </ListGroup>

      <DeleteAccount suspended={setup.suspended} />
    </div>
  );
}
