"use client";

import Script from "next/script";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { PrimaryButton } from "@/components/buttons";
import { finishIdentityVerification, startIdentityVerification } from "./actions";

// 포트원 V2 브라우저 SDK. 인증 창은 통신사·PASS 쪽으로 화면이 아예 넘어갔다 돌아오는 방식(redirect)을 쓴다:
// 폰에서 팝업·iframe보다 안정적이고, 앱(PASS)으로 넘어갔다 돌아오는 흐름과도 맞는다.
const SDK = "https://cdn.portone.io/v2/browser-sdk.js";

type PortOne = {
  requestIdentityVerification: (args: Record<string, unknown>) => Promise<{ code?: string; message?: string } | undefined>;
};
declare global {
  interface Window {
    PortOne?: PortOne;
  }
}

export function IdentityVerify({ returnTo }: { returnTo: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run() {
    setError(null);
    startTransition(async () => {
      const started = await startIdentityVerification();
      if (!started.ok) {
        setError(started.error);
        return;
      }
      const sdk = window.PortOne;
      if (!sdk) {
        setError("인증 창을 열지 못했어요. 새로 불러온 뒤 다시 시도해주세요.");
        return;
      }
      try {
        const res = await sdk.requestIdentityVerification({
          storeId: started.storeId,
          channelKey: started.channelKey,
          identityVerificationId: started.id,
          redirectUrl: `${window.location.origin}${returnTo}`,
        });
        // redirect 방식이면 여기까지 오지 않는다. 돌아왔는데 code가 있으면 실패다
        if (res?.code) {
          setError(res.message ?? "인증을 마치지 못했어요. 다시 시도해주세요.");
          return;
        }
        const done = await finishIdentityVerification(started.id);
        if (!done.ok) {
          setError(done.error);
          return;
        }
        router.replace(done.next);
      } catch {
        setError("인증을 마치지 못했어요. 다시 시도해주세요.");
      }
    });
  }

  return (
    <div className="mt-8">
      <Script src={SDK} strategy="afterInteractive" />
      <PrimaryButton onClick={run} disabled={pending}>
        {pending ? "인증 창을 여는 중" : "휴대폰으로 인증하기"}
      </PrimaryButton>
      {error && (
        <p role="alert" className="mt-3 text-sm text-alert">
          {error}
        </p>
      )}
      <p className="mt-4 text-sm text-muted">
        통신사 인증 화면이나 PASS 앱으로 넘어갔다가 한결로 돌아와요. 중간에 멈췄으면 다시 눌러주세요.
      </p>
    </div>
  );
}
