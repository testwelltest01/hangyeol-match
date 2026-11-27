import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { Shell } from "@/components/Shell";
import { PageTitle } from "@/components/ui";
import { loadMySetup } from "@/lib/match/me";
import { getProgress, PROGRESS_PATH } from "@/lib/progress";
import { getUserId } from "@/lib/supabase/server";
import { ProfileForm } from "./ProfileForm";

export default function ProfilePage() {
  return (
    <Shell back={{ href: "/me", label: "내 정보" }}>
      <PageTitle
        title="내 정보와 자기소개"
        lead="추천 카드에 보이는 정보예요. 언제든 고칠 수 있어요."
      />
      <Suspense fallback={<Loading />}>
        <ProfileGate />
      </Suspense>
    </Shell>
  );
}

async function ProfileGate() {
  const userId = await getUserId();
  const progress = await getProgress(userId);
  if (progress !== "report") redirect(PROGRESS_PATH[progress]);
  const setup = await loadMySetup(userId!);
  if (!setup) redirect("/start");

  return <ProfileForm nickname={setup.nickname} initial={setup.matchProfile ? { ...setup.matchProfile } : null} />;
}
