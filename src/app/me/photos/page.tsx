import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { PrimaryLink } from "@/components/buttons";
import { Shell } from "@/components/Shell";
import { PageTitle } from "@/components/ui";
import { loadMySetup, nextSetupStep, signedPhotoUrls } from "@/lib/match/me";
import { COUNTED_RESULTS, PHOTO_UPLOADS_PER_ACCOUNT, remainingUploads } from "@/lib/photo/rules";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProgress, PROGRESS_PATH } from "@/lib/progress";
import { getUserId } from "@/lib/supabase/server";
import { PhotoSlot } from "./PhotoSlot";

// 사진 분석(AI)이 10~30초 걸려서 제한 시간을 늘린다
export const maxDuration = 300;

export default function PhotosPage() {
  return (
    <Shell back={{ href: "/me", label: "내 정보" }}>
      <PageTitle
        title="사진 2장"
        lead="사진은 소개받은 분에게만 보여요. 올리면 AI가 등록 기준에 맞는지 확인하고, 분위기를 중심으로 더 좋은 사진을 고르거나 찍는 방법을 알려줘요."
      />
      <Suspense fallback={<Loading />}>
        <PhotosGate />
      </Suspense>
    </Shell>
  );
}

async function PhotosGate() {
  const userId = await getUserId();
  const progress = await getProgress(userId);
  if (progress !== "report") redirect(PROGRESS_PATH[progress]);
  const setup = await loadMySetup(userId!);
  if (!setup) redirect("/start");

  const { face, body } = setup.photos;
  const [urls, { data: attempts }] = await Promise.all([
    signedPhotoUrls([face?.path, body?.path].filter((p): p is string => Boolean(p))),
    createAdminClient()
      .from("photo_attempts")
      .select("result")
      .eq("user_id", userId!)
      .in("result", [...COUNTED_RESULTS]),
  ]);
  const remaining = remainingUploads((attempts ?? []).map((a) => a.result));
  const done = Boolean(face && body);
  const nextStep = nextSetupStep(setup, "photos");

  return (
    <div className="mt-8 space-y-10">
      <PhotoSlot
        slot="face"
        title="얼굴 사진"
        tip="얼굴이 잘 보이는 최근 사진을 갤러리에서 골라주세요. 혼자 나오고, 밝은 곳에서 찍은 사진이 좋아요. 새로 찍는다면 창문을 마주 보고, 거울 앞에서 2배 줌으로 찍으면 얼굴이 덜 왜곡돼요."
        current={face ? { url: urls.get(face.path) ?? null, feedback: face.feedback } : null}
        canUpload={remaining > 0}
      />
      <PhotoSlot
        slot="body"
        title="전신 사진"
        tip="다른 사람이 찍어준 사진을 갤러리에서 골라주세요. 최소 무릎 위까지 나와야 해요."
        current={body ? { url: urls.get(body.path) ?? null, feedback: body.feedback } : null}
        canUpload={remaining > 0}
      />
      <p className="text-sm text-muted">
        사진은 얼굴·전신을 합쳐 계정당 {PHOTO_UPLOADS_PER_ACCOUNT}번까지 올릴 수 있어요(기준에 맞지 않아 거절된 사진 포함). {remaining}번
        남았어요. 바꾼 이전 사진은 1년 뒤 지워져요. AI 점수는 사진 개선 안내에만 쓰고 추천
        순위에는 쓰지 않아요.
      </p>
      {done && (
        <PrimaryLink href={nextStep?.href ?? "/match"}>{nextStep ? `다음: ${nextStep.label}` : "오늘의 추천 보기"}</PrimaryLink>
      )}
    </div>
  );
}
