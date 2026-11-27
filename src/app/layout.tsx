import type { Metadata, Viewport } from "next";
import { InAppEscape } from "@/components/InAppEscape";
import { PwaRegister } from "@/components/PwaRegister";
import { splashImages } from "@/lib/pwa/splash";
import { INSTALL_BOOT_SCRIPT } from "@/lib/pwa/install";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import { Suspense } from "react";
import "./globals.css";

const TITLE = "한결 | 결이 맞는 사람";
// 공유 미리보기(카카오톡 등)에 보이는 문구. 다른 소개팅과 다른 점: 왜 맞는지와 어디서 부딪힐지까지 알려준다
const DESCRIPTION = "왜 잘 맞는지, 어디서 부딪힐지까지 알려주는 소개팅. 연락·돈·주말의 결이 맞는 사람을 매일 저녁 한 명 소개해요.";

// 공유 미리보기(카카오톡, 인스타그램 DM 등)의 이미지 주소를 절대 주소로 만들 때 쓴다.
// Vercel이 넣어주는 운영 주소가 있으면 그걸, 없으면(내 컴퓨터) localhost를 쓴다.
const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "한결",
  // 아이폰에서 홈 화면에 추가했을 때 앱처럼(주소창 없이) 열리게. 여는 동안 검은 화면 대신 한결 시작 화면(기기 크기별 그림)
  appleWebApp: { capable: true, title: "한결", statusBarStyle: "default", startupImage: splashImages() },
  // Next는 mobile-web-app-capable만 넣는다. iOS는 예전 이름이 있어야 시작 화면 그림을 쓰는 경우가 있어서 함께 둔다
  other: { "apple-mobile-web-app-capable": "yes" },
  formatDetection: { telephone: false },
  // 이미지는 app/opengraph-image.png 파일이 자동으로 붙는다
  openGraph: {
    type: "website",
    siteName: "한결",
    locale: "ko_KR",
    url: "/",
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // 앱처럼 확대되지 않게 (입력칸을 누를 때 iPhone이 저절로 확대하는 것도 막는다).
  // iOS는 이 설정만으로는 두 손가락 확대를 막지 않아서 PwaRegister가 gesturestart도 막는다
  maximumScale: 1,
  userScalable: false,
  // 홈 화면 앱(iPhone)에서 화면 끝까지 그린다. 그래야 env(safe-area-inset-*)가 실제 값이 되어
  // 아래 탭이 홈 막대·둥근 모서리만큼, 위쪽 바가 상태 표시줄만큼 비켜 앉는다 (없으면 0이라 탭이 바닥에 붙는다)
  viewportFit: "cover",
  themeColor: "#f3f5f8",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* 성별 테마(남자 하늘·여자 분홍)를 첫 그림 전에 붙인다. <html>에 속성이 더해지므로 위에서 hydration 경고를 끈다 */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        {/* 설치 이벤트는 페이지를 연 직후 한 번만 와서 React보다 먼저 받아 둔다 (PwaRegister가 이어받는다) */}
        <script dangerouslySetInnerHTML={{ __html: INSTALL_BOOT_SCRIPT }} />
        {/* 한글 웹폰트: 본문은 프리텐다드, 문장과 제목은 고운바탕 */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* 루트 레이아웃이라 모든 페이지에 적용된다. pages 라우터 기준 경고라 끈다 */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&display=swap"
        />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <PwaRegister />
        {/* 카카오톡 등 앱 안 브라우저로 열리면 바로 Safari(아이폰)·기본 브라우저(안드로이드)로 넘긴다 */}
        <Suspense fallback={null}>
          <InAppEscape />
        </Suspense>
      </body>
    </html>
  );
}
