import { NextResponse, type NextRequest } from "next/server";
import { finishIdentity } from "@/lib/identity/finish";
import { allow } from "@/lib/security";
import { getUserId } from "@/lib/supabase/server";

// 본인인증 화면이 통신사·PASS로 아예 넘어갔다 돌아오는 자리.
// 포트원이 identityVerificationId를 주소에 붙여 보낸다. 여기서 마무리하고 다음 단계로 넘긴다
// (화면을 그리지 않고 넘겨주기만 하는 route handler라, 뒤로 가기로 이 주소에 돌아와도 아무 일이 없다).

const back = (req: NextRequest, error?: string) =>
  NextResponse.redirect(new URL(`/me/identity${error ? `?error=${encodeURIComponent(error)}` : ""}`, req.url));

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("identityVerificationId");
  const userId = await getUserId();
  if (!userId) return NextResponse.redirect(new URL("/login", req.url));
  if (!id) return back(req, "인증이 끝나지 않았어요. 다시 시도해주세요.");
  if (!(await allow(`identity-finish:${userId}`, 20, 3600))) return back(req, "잠시 후 다시 시도해주세요.");

  const res = await finishIdentity(userId, id);
  if (!res.ok) return back(req, res.error);
  return NextResponse.redirect(new URL(res.next, req.url));
}
