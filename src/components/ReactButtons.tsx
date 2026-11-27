"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { react } from "@/app/match/actions";
import { IconHeart } from "@/components/icons";

/**
 * 관심 있어요 / 넘기기.
 * 2026-11-27부터 관심이 곧 수락이라 따로 수락하는 단계가 없다 (서로 관심이면 바로 대화방)

 */
export function ReactButtons({ targetId }: { targetId: string }) {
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
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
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
