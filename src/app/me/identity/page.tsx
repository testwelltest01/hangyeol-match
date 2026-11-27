import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Callout } from "@/components/app-ui";
import { PrimaryLink } from "@/components/buttons";
import { IconCheck, IconLock } from "@/components/icons";
import { Loading } from "@/components/Loading";
import { Shell } from "@/components/Shell";
import { identityEnabled, myIdentity } from "@/lib/identity/server";
import { MIN_AGE } from "@/lib/identity/rules";
import { loadMySetup, nextSetupStep } from "@/lib/match/me";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUserId } from "@/lib/supabase/server";
import { IdentityVerify } from "./IdentityVerify";

export const metadata = { title: "휴대폰 본인인증 | 한결" };

export default function IdentityPage({ searchParams }: PageProps<"/me/identity">) {
  return (
    <Shell back={{ href: "/me", label: "내 정보" }}>
      <h1 className="font-serif text-[1.7rem] font-bold leading-tight">휴대폰 본인인증</h1>
      <Suspense fallback={<Loading />}>
        <IdentityGate searchParams={searchParams} />
      </Suspense>
    </Shell>
  );
}

async function IdentityGate({ searchParams }: { searchParams: PageProps<"/me/identity">["searchParams"] }) {
  const userId = await getUserId();
  if (!userId) redirect("/login");
  const { error } = await searchParams;

  if (!identityEnabled()) {
    return (
      <div className="mt-6">
        <Callout>본인인증은 준비 중이에요. 준비되면 알려드릴게요. 먼저 다른 단계를 채워주세요.</Callout>
      </div>
    );
  }

  const admin = createAdminClient();
  const [mine, setup] = await Promise.all([myIdentity(admin, userId), loadMySetup(userId)]);

  if (mine) {
    const next = setup ? nextSetupStep(setup, "identity") : null;
    return (
      <div className="mt-6">
        <div className="flex items-center gap-2 rounded-2xl bg-moss/10 px-4 py-4">
          <span className="text-moss">
            <IconCheck size={20} strong />
          </span>
          <p className="font-semibold">본인인증을 마쳤어요</p>
        </div>
        <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">
          휴대폰으로 확인한 나이와 성별을 쓰고 있어요. 이름·전화번호·생년월일은 저장하지 않았어요.
        </p>
        {next && (
          <div className="mt-8">
            <PrimaryLink href={next.href}>다음: {next.label}</PrimaryLink>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mt-2">
      <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">
        소개를 받기 전에 한 번만 해요. 서로 처음 만나는 자리라, 적어도 나이와 성별은 사실인 사람끼리 만나야 한다고
        생각했어요.
      </p>
      <ul className="mt-5 space-y-3 text-[15px]">
        <li className="flex gap-2.5">
          <span className="mt-0.5 shrink-0 text-indigo">
            <IconLock size={18} />
          </span>
          <span>
            만 {MIN_AGE}세 이상인지, 적어 둔 나이·성별이 사실인지 확인해요. 다르면 인증 결과로 고쳐요.
          </span>
        </li>
        <li className="flex gap-2.5">
          <span className="mt-0.5 shrink-0 text-indigo">
            <IconLock size={18} />
          </span>
          <span>이용이 정지된 사람이 탈퇴하고 다시 가입하는 걸 막아요.</span>
        </li>
      </ul>
      <div className="mt-6 rounded-2xl bg-mist px-4 py-4 text-sm leading-relaxed text-ink-soft">
        <p className="font-semibold text-ink">저장하는 것과 저장하지 않는 것</p>
        <p className="mt-2">
          저장하는 것: 태어난 해, 성별, 그리고 같은 사람인지 알아보는 값을 되돌릴 수 없게 바꾼 것.
        </p>
        <p className="mt-1">저장하지 않는 것: 이름, 전화번호, 생년월일, 통신사.</p>
      </div>
      {error && (
        <p role="alert" className="mt-4 text-sm text-alert">
          {error}
        </p>
      )}
      <IdentityVerify returnTo="/me/identity/done" />
    </div>
  );
}
