"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { react } from "@/app/match/actions";
import { IconHeart } from "@/components/icons";

/**
 * 관심 있어요 / 넘기기.
 * 2026-11-27부터 관심이 곧 수락이라 따로 수락하는 단계가 없다 (서로 관심이면 바로 대화방)
 *
 * needsVerify면 '관심 있어요' 자리에 인스타 인증 안내를 둔다 (서버도 `react`에서 다시 막는다).
 * 넘기기는 인증 없이도 되게 둔다: 보고 싶지 않은 사람을 치우는 건 막을 일이 아니다
 */
export function ReactButtons({ targetId, needsVerify = false }: { targetId: string; needsVerify?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function send(kind: "interest" | "pass") {
    if (kind === "pass" && !window.confirm("넘기면 다시 볼 수 없어요. 넘길까요?")) return;
    setError(null);
    startTransition(async () => {
      const res = await react(targetId, kind);
      if (!res.ok) setError(res.error);
      router.refresh();
    });
  }

  return (
    <div>
      {needsVerify && (
        <div className="mb-3 rounded-2xl bg-mist px-4 py-4">
          <p className="text-[15px] font-semibold">관심을 보내려면 인스타 인증이 필요해요</p>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
            서로 관심을 보내면 바로 대화방이 열리고, 거기서 인스타 아이디를 주고받아요. 전화번호 대신 인스타 계정을
            주고받기 때문에, 그 계정이 정말 본인 것인지 양쪽 모두 확인해요.
          </p>
          <Link
            href="/me/contact"
            className="mt-3 inline-block rounded-full border border-primary px-4 py-2 text-sm font-semibold text-primary"
          >
            인스타 인증하기
          </Link>
        </div>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending || needsVerify}
          onClick={() => send("interest")}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-primary transition active:scale-[0.98] active:opacity-80 px-4 py-3 font-semibold text-white disabled:bg-line disabled:text-muted"
        >
          <IconHeart size={18} strong />
          관심 있어요
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => send("pass")}
          className="rounded-full border border-line px-4 py-3 text-ink-soft disabled:opacity-60"
        >
          넘기기
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-alert">
          {error}
        </p>
      )}
    </div>
  );
}
