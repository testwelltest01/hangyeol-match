import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { Shell } from "@/components/Shell";
import { OPTIONAL_STEPS, firstIncompleteStep, type Answers, type TestGender } from "@/lib/items";
import { createClient, getUserId } from "@/lib/supabase/server";
import { TestRunner } from "../TestRunner";

export const metadata = { title: "결 검사 | 한결" };

/** 선택 검사(결 검사). 소개는 이미 받을 수 있고, 하면 리포트와 추천 이유가 붙는다 */
export default function DeepTestPage() {
  return (
    <Shell back={{ href: "/report", label: "내 결" }} syncTheme>
      <Suspense fallback={<Loading />}>
        <DeepTestGate />
      </Suspense>
    </Shell>
  );
}

async function DeepTestGate() {
  const userId = await getUserId();
  if (!userId) redirect("/login");

  const supabase = await createClient();
  const [{ data }, { data: profile }] = await Promise.all([
    supabase.from("test_answers").select("answers").eq("user_id", userId).maybeSingle(),
    supabase.from("profiles").select("gender").eq("id", userId).maybeSingle(),
  ]);
  if (!profile) redirect("/onboarding");

  const answers = (data?.answers as Answers) ?? {};
  const gender: TestGender = profile.gender === "female" ? "female" : "male";

  return (
    <TestRunner
      initialAnswers={answers}
      initialStep={firstIncompleteStep(answers, gender, OPTIONAL_STEPS)}
      gender={gender}
      kind="optional"
    />
  );
}
