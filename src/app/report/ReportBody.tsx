import Link from "next/link";
import type { ReactNode } from "react";
import { TraitBar, ValueTrack } from "@/components/ReportParts";
import { IconSliders } from "@/components/icons";
import type { ExtraCard } from "@/lib/extra/cards";
import type { Trait } from "@/lib/items";
import type { Report } from "@/lib/report";
import { InviteBox } from "./InviteBox";
import { LoveEntry, type LoveEntryState } from "./LoveEntry";
import { ReportTabs } from "./ReportTabs";

function ExtraCards({ cards, admin }: { cards: ExtraCard[]; admin: boolean }) {
  return (
    <ul className="space-y-3">
      {cards.map((c) => (
        <li key={c.id} className="rounded-2xl bg-surface px-5 py-4 ring-1 ring-line/80">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-semibold">{c.title}</h3>
            <span className="shrink-0 text-sm text-muted">약 {c.minutes}분</span>
          </div>
          {c.result ? (
            <>
              <p className="mt-2 font-serif leading-relaxed">{c.result.headline}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-muted">{c.result.share ? "추천받은 상대에게 요약이 보여요" : "나만 볼 수 있어요"}</span>
                {!admin && (
                  <Link href={`/extra/${c.id}`} className="text-muted underline underline-offset-4">
                    다시 하기
                  </Link>
                )}
              </div>
            </>
          ) : (
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[15px] text-ink-soft">{c.short}</p>
              {admin ? (
                <span className="text-sm text-muted">아직 안 했어요</span>
              ) : (
                <Link href={`/extra/${c.id}`} className="shrink-0 rounded-full border border-primary px-4 py-1.5 text-sm font-semibold text-primary hover:bg-primary hover:text-white">
                  시작하기
                </Link>
              )}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

/** 결 검사(선택)를 아직 안 한 사람에게 보여주는 안내. 2026-11-27 사용자 결정으로 긴 검사가 선택이 됐다 */
function DeepTestInvite() {
  return (
    <section className="mt-6 rounded-[22px] bg-surface px-5 py-6 ring-1 ring-line/80">
      <h2 className="font-serif text-[1.25rem] font-bold leading-snug">결 검사를 하면 여기가 채워져요</h2>
      <p className="mt-2.5 text-[15px] leading-relaxed text-ink-soft">
        연락 빈도, 돈 쓰는 방식, 다툰 뒤 푸는 방식 같은 생활 장면에서 내가 어느 쪽인지 정리해드려요. 추천하는 사람에게도 무엇이 비슷하고 어디서 부딪힐 수 있는지 함께 보여요.
      </p>
      <p className="mt-2 text-sm text-muted">약 11분 · 단계마다 저장돼서 나중에 이어서 할 수 있어요</p>
      <Link
        href="/test/deep"
        className="mt-5 flex h-12 w-full items-center justify-center rounded-full bg-primary text-[15px] font-semibold text-white active:scale-[0.98] active:opacity-80"
      >
        결 검사 시작하기
      </Link>
    </section>
  );
}

/** 탭 안의 한 덩어리: 짧은 설명과 하얀 카드. 제목은 탭 이름이 맡아서 두 번째 덩어리부터만 쓴다. plain이면 카드 없이 (안에 카드 목록이 있을 때) */
function Section({
  title,
  lead,
  icon,
  plain = false,
  children,
}: {
  title?: string;
  lead?: string;
  icon?: ReactNode;
  plain?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="[&+&]:mt-9">
      {title && (
        <h2 className="mb-1.5 flex items-center gap-2 px-1 text-[1.05rem] font-semibold text-ink">
          {icon && <span className="text-indigo">{icon}</span>}
          {title}
        </h2>
      )}
      {lead && <p className="px-1 text-[14px] leading-relaxed text-muted">{lead}</p>}
      <div className={`${lead || title ? "mt-4" : ""} ${plain ? "" : "rounded-[22px] bg-surface px-5 py-6 ring-1 ring-line/80"}`}>{children}</div>
    </section>
  );
}

export function ReportParts({
  nickname,
  report,
  friendBigFive,
  friendCount,
  minFriendCount,
  inviteToken,
  viewer = "owner",
  extras,
  love,
  detailed,
}: {
  nickname: string;
  report: Report;
  friendBigFive: Record<Trait, number> | null;
  friendCount: number;
  minFriendCount: number;
  inviteToken: string | null;
  /** admin이면 관리자 화면 안에서 읽기 전용으로 보여준다 (초대·공유·매칭 버튼 없음) */
  viewer?: "owner" | "admin";
  /** 추가 검사 카드 ('더 알아보기' 탭) */
  extras: ExtraCard[];
  /** 연애 상황 보고서 입구 (회원 화면에만, 관리자 화면에는 없음) */
  love?: LoveEntryState;
  /** 결 검사(선택)까지 했는지. false면 가치관·성격 묶음 대신 검사 안내를 보여준다 */
  detailed: boolean;
}) {
  const admin = viewer === "admin";
  const extraSection = (
    <Section plain lead="한결이 직접 만든 짧은 시범 검사예요. 하고 싶은 것만 골라서 해보세요. 추천 계산에는 쓰지 않아요.">
      <ExtraCards cards={extras} admin={admin} />
    </Section>
  );
  return (
    <article>
      {admin ? (
        <h2 className="font-serif text-[1.6rem] font-bold leading-tight">{nickname}님의 연애 결</h2>
      ) : (
        <h1 className="font-serif text-[2rem] font-bold leading-tight">{nickname}님의 연애 결</h1>
      )}
      <p className="mt-2 text-[15px] text-ink-soft">
        {detailed
          ? "검사 답을 바탕으로 정리했어요. 이 결과로 결이 맞는 사람을 추천해요."
          : "조건에 맞는 사람은 지금도 소개받을 수 있어요. 결 검사를 하면 무엇이 비슷한지까지 알려드려요."}
      </p>
      {love && <LoveEntry state={love} />}

      {!detailed && (
        <>
          <DeepTestInvite />
          <section className="mt-10">
            <h2 className="mb-1.5 px-1 text-[1.05rem] font-semibold text-ink">더 알아보기</h2>
            {extraSection}
          </section>
        </>
      )}

      {detailed && (
      <>
      {/* 가치관·오해 포인트·성격·친구가 보는 나·더 알아보기를 화면 안 탭으로: 한 번에 한 묶음만 보여서 페이지가 길어지지 않는다.
          고른 탭은 주소 #에 남아 /report#friends, /report#extra 같은 링크가 그대로 동작한다 (관리자 화면은 화면 안에서만 기억) */}
      <ReportTabs
        syncHash={!admin}
        sticky={!admin}
        tabs={[
          {
            id: "values",
            label: "가치관",
            content: (
              <>
                <Section lead="점이 놓인 쪽이 내 생각에 더 가까워요. 영역 옆 문구는 상대와 다를 때 얼마나 신경 쓰이는지예요.">
                  <div className="divide-y divide-line/70">
                    {report.domains.map((d) => (
                      <div key={d.domain} className="py-6 first:pt-0 last:pb-0">
                        <div className="flex items-baseline justify-between gap-3">
                          <h3 className="text-lg font-semibold">{d.label}</h3>
                          <span className="shrink-0 text-sm text-muted">{d.importanceLabel}</span>
                        </div>
                        <div className="mt-3 space-y-4">
                          {d.items.map((item) => (
                            <ValueTrack key={item.id} item={item} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </Section>
                <Section icon={<IconSliders size={20} />} title="꾸밈과 조건">
                  <dl className="grid grid-cols-[6.5rem_1fr] gap-y-3 text-[15px]">
                    <dt className="text-muted">나의 꾸밈</dt>
                    <dd>{report.groomingLabel}</dd>
                    <dt className="text-muted">편한 상대</dt>
                    <dd>{report.groomingPreferenceLabel}</dd>
                    {report.dealbreakers.map((d) => (
                      <div key={d.label} className="contents">
                        <dt className="text-muted">{d.label}</dt>
                        <dd>{d.value}</dd>
                      </div>
                    ))}
                  </dl>
                </Section>
              </>
            ),
          },
          {
            id: "tips",
            label: "오해 포인트",
            content: (
              <Section lead="상대와 생각이 다를 때 오해가 생기기 쉬운 순간이에요.">
                {report.tips.length ? (
                  <ul className="space-y-5">
                    {report.tips.map((tip) => (
                      <li key={tip} className="border-l-2 border-indigo pl-4 font-serif text-[1.05rem] leading-relaxed">
                        {tip}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-ink-soft">한쪽으로 크게 기운 답이 없어요. 대부분의 상대와 이야기하며 맞춰갈 수 있는 편이에요.</p>
                )}
              </Section>
            ),
          },
          {
            id: "traits",
            label: "성격",
            content: (
              <Section
                lead={
                  friendBigFive
                    ? "동그라미는 내가 본 나, 마름모는 친구들이 본 나예요."
                    : "IPIP 성격 5요인 검사 결과예요. 좋고 나쁨이 아니라 방향의 차이예요."
                }
              >
                <div className="space-y-7">
                  {report.traits.map((t) => (
                    <TraitBar key={t.trait} trait={t} friendScore={friendBigFive?.[t.trait]} />
                  ))}
                </div>
              </Section>
            ),
          },
          {
            id: "friends",
            label: "친구가 보는 나",
            content: (
              <Section>
                {admin ? (
                  <p className="text-ink-soft">
                    친구 {friendCount}명이 평가했어요. 회원에게는 {minFriendCount}명 이상일 때부터 평균이 보여요.
                  </p>
                ) : (
                  <InviteBox initialToken={inviteToken} count={friendCount} minCount={minFriendCount} />
                )}
              </Section>
            ),
          },
          { id: "extra", label: "더 알아보기", content: extraSection },
        ]}
      />
      </>
      )}
    </article>
  );
}
