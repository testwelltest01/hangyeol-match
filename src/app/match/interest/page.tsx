import Link from "next/link";
import { EmptyState } from "@/components/app-ui";
import { IconHeart } from "@/components/icons";
import { Callout } from "@/components/app-ui";
import { needsIgVerify } from "@/lib/instagram/rules";
import { igOfficial } from "@/lib/instagram/server";
import { daysLeftLabel, INTEREST_RESPONSE_DAYS } from "@/lib/match/rules";
import { loadMatch, MatchFrame, MatchNotices, PairRow, Section } from "../frame";

export default function InterestPage() {
  return (
    <MatchFrame current="interest" title="관심" sub="서로 관심을 보내면 대화가 시작돼요.">
      <InterestGate />
    </MatchFrame>
  );
}

async function InterestGate() {
  const data = await loadMatch();
  const { d, setup } = data;
  const empty = d.received.length === 0 && d.sentInterest.length === 0;
  // 나에게 온 관심에 답하려면 내 인스타 인증이 필요하다
  const needsVerify = needsIgVerify({ official: igOfficial(), verified: Boolean(setup?.contact?.instagramVerified) });

  return (
    <>
      <MatchNotices data={data} />
      {empty ? (
        <EmptyState
          icon={<IconHeart size={26} />}
          title="아직 주고받은 관심이 없어요"
          body="오늘의 추천에서 마음이 가는 사람에게 관심을 보내보세요."
          action={
            <Link href="/match" className="inline-block rounded-full border border-primary px-5 py-2.5 text-[15px] font-semibold text-primary hover:bg-primary hover:text-white">
              오늘의 추천 보기
            </Link>
          }
        />
      ) : (
        <div className="space-y-8">
          {needsVerify && d.received.length > 0 && (
            <Callout
              action={
                <Link href="/me/contact" className="text-[14px] font-semibold text-indigo underline underline-offset-4">
                  인스타 인증하기
                </Link>
              }
            >
              관심에 답하려면 인스타 인증이 필요해요. 서로 관심을 보내면 대화방에서 인스타 아이디를 주고받게 돼요.
            </Callout>
          )}
          {d.received.length > 0 && (
            <Section
              title="나에게 관심을 보냈어요"
              lead={`관심을 보낸 지 ${INTEREST_RESPONSE_DAYS}일이 지나도록 답하지 않으면 응답 없음으로 넘어가요.`}
            >
              {d.received.map((c) => (
                <PairRow key={c.id} card={c} note={daysLeftLabel(c.daysLeft)} />
              ))}
            </Section>
          )}
          {d.sentInterest.length > 0 && (
            <Section title="내가 관심을 보냈어요" lead={`상대도 관심을 보내면 바로 대화방이 열려요. ${INTEREST_RESPONSE_DAYS}일 안에 답이 없으면 목록에서 빠져요.`}>
              {d.sentInterest.map((c) => (
                <PairRow key={c.id} card={c} note="기다리는 중" waiting />
              ))}
            </Section>
          )}
        </div>
      )}
    </>
  );
}
