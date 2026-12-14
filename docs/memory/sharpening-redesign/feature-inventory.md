# bcalendar 기능 목록 (재디자인 전 기준선)

작성 기준: 2026-12-14. 브랜치 `feat/sharpening-redesign` 의 작업 트리(재디자인 코드 변경 전). 코드는 읽기만 했고 실행해 재현하지 않았다. 확인하지 못한 것은 "미확인", 코드 읽기 추론은 "추정" 으로 표시한다.

읽은 범위: `app/` 전체, `widgets/` 5개, `features/calendar/` 15개, `features/ai-chat/` 6개, `shared/ui/` 전부, `shared/hooks/use-calendar.ts`, `shared/lib/` 전부, `shared/constant/` 전부, `entities/calendar/*`, `entities/ai/*`, `proxy.ts`, `next.config.mjs`, `tests/` 중 UI 에 닿는 것과 테스트 이름 전체, `docs/bug-hunt-2026-07-10.md`.

경로 약어: 모든 경로는 `/Users/hyunseokbyun/development/Calendar` 기준 상대 경로. `a.tsx:10-20` 은 10~20줄.

공통 폭 기준: Tailwind 기본 `sm` 640px, `md` 768px, 그리고 viewport 기준 임의 값 `min-[900px]`. 컨테이너 쿼리는 쓰지 않는다. `lg` 이상은 화면 코드에 없다.

화면 구성: 4개 라우트. `/` 홈, `/about` 소개, `/login` 로그인, `/calendar` 캘린더(보호됨). 모두 한국어 고정 `html lang='ko'`(`app/layout.tsx:64`).

범례: 조작 열의 "M / K / T" 는 마우스 / 키보드 / 터치. "-" 는 그 입력으로는 할 수 없다(코드 기준).

---

## 1. 전역 (F-001 ~ F-010)

| ID | 기능 · 상태 | 조작 (M / K / T) | 근거 | 접근성 · 폭 |
| --- | --- | --- | --- | --- |
| F-001 | 테마 3단: 시스템(기본) / 라이트 / 다크. `class` 속성으로 적용, 전환 시 CSS 트랜지션 비활성. **화면에 테마 선택 UI 는 없다**(메뉴 · 버튼 없음). 바꾸는 방법은 F-002 와 OS 설정 뿐 | OS 설정 변경(system) | `shared/ui/theme-provider.tsx:48-53`, `app/layout.tsx:66` | 전 폭 동일 |
| F-002 | `d` 키로 라이트 ↔ 다크 즉시 전환(`resolvedTheme` 기준). 무시 조건: `defaultPrevented`, 키 반복, Cmd/Ctrl/Alt 동반, 포커스가 INPUT / TEXTAREA / SELECT / contentEditable. 전역 `window` keydown | M: - / K: `d` / T: - | `shared/ui/theme-provider.tsx:14-46` | 포커스가 버튼 · 그리드여도 동작한다. IME 입력 중 `d` 키 판정은 미확인 |
| F-003 | 토스트(sonner, `richColors`, 우하단). 쓰이는 곳: 일정 생성 성공 · 실패, 수정 실패, 삭제 성공 · 실패, 그룹 생성 · 수정 · 삭제 성공 · 실패(수정 성공은 토스트 없음), AI 모델 새로고침 실패, AI 응답 실패 | (자동) | `app/layout.tsx:68`, `entities/calendar/query.ts:52-53,78,98,103,115-116,140,152-153`, `entities/ai/query.ts:35`, `widgets/ai-chat/ai-chat-widget.tsx:78` | `Toaster` 에 `theme` 속성이 없어 next-themes 와 연결되지 않는다(O-02) |
| F-004 | 메타데이터: 제목 `BCalendar`(템플릿 `%s \| BCalendar`), 설명, OG, Twitter 카드, robots index/follow, favicon `/favicon.ico` | (자동) | `app/layout.tsx:8-41` | - |
| F-005 | 글꼴: `next/font/local` 로 M PLUS 1 Code(가변) → `--font-sans`, Nanum Gothic 400/700 → `--font-korean`. `--font-sans` 가 둘을 겹쳐 쓰고 `--font-heading` 도 같은 값 | (자동) | `app/layout.tsx:43-56,64`, `app/globals.css:8-9,126-128`, `public/fonts/*` 3개 | A-5 로 제거 예정 |
| F-006 | 전역 기본 스타일: `* { border-border outline-ring/50 tabular-nums }`, `body { bg-background text-foreground }`, `html { font-sans }`. 화면 곳곳의 `border-b` `border-r` 가 색 지정 없이 이 규칙에 기대고, 숫자는 전부 고정폭 | (자동) | `app/globals.css:119-129` | 깨지면 안 되는 구현 의존 C-14 |
| F-007 | 인증 가드: `/calendar` 접근 시 쿠키가 없거나 세션 검증(`/api/auth/get-session`) 실패하면 `/login` 으로 리다이렉트. 서버 액션도 매번 세션과 Origin == Host 를 검증 | (자동) | `proxy.ts:3-39`, `entities/calendar/api.ts:21-45` | 화면 요소 없음 |
| F-008 | 서버 상태 기본값: staleTime 60초, gcTime 5분, retry 1회. `(app)` 라우트 그룹(`/calendar`)에만 적용. 홈 · 소개 · 로그인에는 QueryProvider 가 없다 | (자동) | `app/(app)/layout.tsx:4-6`, `shared/lib/query-provider.tsx:7-22`, `shared/constant/query.ts` | - |
| F-009 | 보안 헤더(X-Frame-Options DENY, nosniff, HSTS 등). 화면과 무관하지만 iframe · 외부 리소스 삽입 디자인은 불가 | (자동) | `next.config.mjs:5-19` | - |
| F-010 | 라우트: `/`(marketing), `/about`, `/login`, `/calendar`(Suspense). 뒤로가기 · 링크 이동 외 라우팅 UI 없음. 로그인한 사용자가 `/login` 에 와도 리다이렉트하지 않는다 | M · K · T 링크 | `app/(marketing)/page.tsx`, `app/(marketing)/about/page.tsx`, `app/login/page.tsx`, `app/(app)/calendar/page.tsx` | - |

---

## 2. 홈 (F-011 ~ F-015) — `widgets/home/home-widget.tsx`

| ID | 기능 · 상태 | 조작 (M / K / T) | 근거 | 접근성 · 폭 |
| --- | --- | --- | --- | --- |
| F-011 | 상단 내비: 화면 상단 고정(`fixed top-0 z-50`, 높이 h-14, 반투명 배경 + blur, 하단 선). 좌측 로고 링크 `bcalendar` → `/`, 우측 "소개" 링크 → `/about`, "시작하기" ghost 버튼 링크 | M · K · T 클릭 | `home-widget.tsx:21-35` | `<nav>`. 내용 폭 max-w-5xl, 좌우 24px. 모바일 전용 분기 없음(380px 에서도 한 줄) |
| F-012 | 세션 기반 행선지: `useSession()` 결과가 있으면 `/calendar`, 없으면 `/login`. "시작하기"(F-011)와 "무료로 시작"(F-013) 두 버튼에 적용. 세션 확인 전에는 `/login` | 클릭 | `home-widget.tsx:16-17,31,58` | - |
| F-013 | 히어로(화면 높이 가득, 가운데 정렬): 보조 문구 "CalDAV · ICS · 오픈 스탠다드", 제목 "당신의 시간을 / 깔끔하게"(둘째 줄 primary 색), 설명, 버튼 2개("무료로 시작" lg, "더 알아보기" outline lg → `/about`). 진입 시 stagger 페이드업 | 클릭 | `home-widget.tsx:37-64`, `shared/constant/motion.ts` | 제목 `h1`. `sm`(640px) 에서 제목 text-4xl → text-6xl |
| F-014 | 기능 카드 3장(드래그 & 드롭 · CalDAV 지원 · ICS 내보내기). 뷰포트 진입 시 순차 페이드업(`once`) | (자동) | `home-widget.tsx:66-86`, `shared/constant/marketing.ts:20-24` | `sm` 미만 1열, `sm` 이상 3열. 카드 `h3` |
| F-015 | 푸터 "© 2026 bcalendar"(연도 하드코딩) | - | `home-widget.tsx:88-90` | - |

---

## 3. 소개 (F-016 ~ F-020) — `widgets/about/about-widget.tsx`

| ID | 기능 · 상태 | 조작 | 근거 | 접근성 · 폭 |
| --- | --- | --- | --- | --- |
| F-016 | 상단 내비: F-011 과 같은 구조. "소개" 링크는 현재 페이지로 강조(`font-medium`), "시작하기" 는 항상 `/login`(홈과 달리 세션 분기 없음) | 클릭 | `about-widget.tsx:17-31` | - |
| F-017 | 히어로: 제목 "오픈 스탠다드 위에 / 세워진 캘린더", 설명. 높이 min 60vh. 진입 stagger | (자동) | `about-widget.tsx:33-49` | `h1`. `sm` 에서 text-3xl → text-5xl |
| F-018 | 상세 4블록(CalDAV 동기화 · ICS 구독 · 직관적인 인터페이스 · 다국어 지원). 뷰포트 진입 시 페이드업 | (자동) | `about-widget.tsx:51-63`, `shared/constant/marketing.ts:1-18` | 블록 제목 `h2`. 내용 폭 max-w-3xl |
| F-019 | 하단 CTA: "시작해보세요" + "무료로 사용할 수 있습니다." + "무료로 시작" lg 버튼 → `/login` | 클릭 | `about-widget.tsx:65-76` | `h2` |
| F-020 | 푸터 "© 2026 bcalendar" | - | `about-widget.tsx:78-80` | - |

---

## 4. 로그인 (F-021 ~ F-024) — `widgets/login/login-widget.tsx`

| ID | 기능 · 상태 | 조작 | 근거 | 접근성 · 폭 |
| --- | --- | --- | --- | --- |
| F-021 | 가운데 정렬 카드: 제목 `bcalendar`, 설명 "로그인하여 캘린더를 시작하세요". 진입 시 페이드업 + 지연 페이드인 | (자동) | `login-widget.tsx:16-37` | `h1`. 폭 max-w-sm, 좌우 16px. 모바일 전용 분기 없음 |
| F-022 | GitHub 로그인: outline 버튼(GitHub 로고 svg + "GitHub로 로그인"). `signIn.social({ provider: 'github', callbackURL: <origin>/calendar })` | 클릭 / Enter · Space / 탭 | `login-widget.tsx:11-12,40-45` | 로고 svg 에 `aria-hidden` 없음 |
| F-023 | Google 로그인: outline 버튼(4색 Google 로고 svg + "Google로 로그인"). 같은 callbackURL | 같음 | `login-widget.tsx:13,46-66` | svg 에 하드코딩 색 4개(`#4285F4` `#34A853` `#FBBC05` `#EA4335`) |
| F-024 | 상태: 로딩 중 표시 · 비활성 · 실패 토스트가 **없다**. 클릭하면 반환값을 쓰지 않고 이동만 기다린다 | - | `login-widget.tsx:12-13` | 보고만 한다(O-14) |

---

## 5. 캘린더 셸 (F-025 ~ F-037)

구성: `CalendarWidget`(`widgets/calendar/calendar-widget.tsx`)이 `Calendar` 컨텍스트 아래에 데스크톱 사이드바, 모바일 서랍, 본문(헤더 + 그리드), AI 패널을 가로로 배치한다. 루트는 `flex h-screen`(`calendar-widget.tsx:104`, `features/calendar/calendar.tsx:62`).

| ID | 기능 · 상태 | 조작 (M / K / T) | 근거 | 접근성 · 폭 |
| --- | --- | --- | --- | --- |
| F-025 | 페이지 로딩: 서버 컴포넌트가 `connection()` 후 "오늘"(UTC 날짜 `toISOString().slice(0,10)`) 기준 6주 그리드 범위 일정 + 그룹을 동시에 가져와 `CalendarWidget` 에 초기값으로 전달. 가져오는 동안 `CalendarLoading` 스켈레톤(F-100) | (자동) | `app/(app)/calendar/page.tsx:8-23` | 서버 `today` 는 UTC 라 한국 0~9시에는 어제 날짜가 된다(O-01) |
| F-026 | 초기 상태: 현재 월 = 오늘이 속한 달, 선택 날짜 = 오늘. 일정 없는 일정 필터: 그룹이 없는 일정(`groupId` 빈 값)은 항상 표시, 그룹이 있으면 그 그룹이 보이는(visible) 때만 표시 | (자동) | `shared/hooks/use-calendar.ts:69-79` | - |
| F-027 | 헤더 월 제목: "12월 2026" 형태(`monthNames[월] 연도`). 월이 바뀔 때 스크린리더에 알림 | (표시) | `calendar-header.tsx:20-21,33-35` | `h1` + `aria-live='polite'`. 헤더 `role='toolbar'` `aria-label='Calendar navigation'`(영어) |
| F-028 | 이전 달 / 다음 달 버튼(ghost icon-sm, 화살표 아이콘). 월 이동 시 `onMonthChange` 로 위젯의 조회 범위가 바뀌어 새 달 일정을 다시 조회 | M / K(Tab + Enter) / T | `calendar-header.tsx:42-47`, `use-calendar.ts:81-87`, `calendar-widget.tsx:35-36,85-87` | `aria-label` 'Previous month' · 'Next month'(영어) |
| F-029 | "오늘" 버튼(outline sm): 현재 월 = 오늘 달로 이동 + 선택 날짜 = 오늘 | 같음 | `calendar-header.tsx:39-41`, `use-calendar.ts:88-91` | `aria-label` = "오늘" |
| F-030 | 사이드바 열기 햄버거 버튼(`md` 미만에서만, 인라인 svg 3줄) → 서랍 열림 | M / K / T | `calendar-header.tsx:26-32`, `calendar-widget.tsx:124` | `aria-label='Toggle sidebar'`(영어). `md`(768px) 이상 숨김 |
| F-031 | 데스크톱 사이드바: 폭 w-56(224px), 우측 선, `md` 이상에서만 표시(`hidden md:flex`). 내용: 미니 달력(F-038) + 구분선 + 그룹(F-040~) + 하단 내보내기(F-083) | - | `calendar-widget.tsx:105-114`, `calendar-sidebar.tsx:188-191` | - |
| F-032 | 모바일 사이드바 서랍: vaul `Drawer` 를 방향 지정 없이 써서 **아래에서 올라오는 바텀 시트**(max-h 80vh, 윗면 손잡이). 안에 별도 `CalendarSidebar` 인스턴스(`w-full border-r-0`). 내보내기(F-083)는 **서랍에 없다**. 오버레이 클릭 · 아래로 드래그 · Esc 로 닫힘 | M / K / T(스와이프) | `calendar-widget.tsx:116-120`, `shared/ui/drawer.tsx:37-53` | `md` 미만에서만 의미(`md:hidden`). 내보내기가 모바일에서 불가능(O-06) |
| F-033 | AI 토글 버튼(헤더 우측, "오늘" 버튼 앞): AI 프로바이더가 하나라도 `active` 일 때만 표시. 열림 상태면 `bg-muted` + `aria-pressed` | M / K / T | `calendar-widget.tsx:39-40,125`, `features/ai-chat/ai-chat-toggle.tsx:14-24` | `aria-label` = "AI 어시스턴트", `aria-pressed`. 전 폭 표시 |
| F-034 | 월 이동 중 데이터: 새 달의 쿼리가 끝나기 전에는 `data` 가 비어 초기 달 일정(`initialEvents`)으로 대체된다. 로딩 표시 없음(BUG-7, 미수정) | (자동) | `calendar-widget.tsx:41` | O-04 |
| F-035 | 에러 경계: 화면 렌더 중 예외가 나면 "문제가 발생했습니다." + "다시 시도" outline 버튼(상태 리셋). 서버 컴포넌트의 로드 실패는 이 경계 밖 | M / K / T | `calendar.tsx:61`, `calendar-error-boundary.tsx:11-36` | - |
| F-036 | 낙관적 갱신: 일정 수정 · 삭제, 그룹 수정(표시 토글 포함)은 서버 응답 전에 캐시를 먼저 바꾸고 실패 시 되돌린 뒤 토스트. 생성 · 그룹 삭제는 낙관적 갱신이 없고 끝난 뒤 다시 조회 | (자동) | `entities/calendar/query.ts:48-158` | 드래그 후 막대가 바로 이동하는 것은 이 덕분 |
| F-037 | 월 이동은 `Date` 객체(현재 달 임의 일자)로, 조회 범위는 `getMonthGridRange`(해당 달 1일이 속한 주의 일요일부터 42일)로 계산. 그리드와 조회 범위가 같은 규칙이어야 한다 | (자동) | `shared/lib/calendar-utils.ts:15-38`, `tests/features/calendar/lib/grid-range.test.ts` | C-12 |

---

## 6. 미니 달력 (F-038 ~ F-039) — `features/calendar/calendar-sidebar.tsx:24-71`

| ID | 기능 · 상태 | 조작 | 근거 | 접근성 · 폭 |
| --- | --- | --- | --- | --- |
| F-038 | 미니 달력 표시: 월 제목(`text-sm font-medium`), 요일 줄(10px), 6주 × 7일 숫자(11px, 20px 원형 셀). 오늘은 `bg-primary` 원, 다른 달 날짜는 `text-muted-foreground/40`. **날짜를 눌러도 아무 일도 없다**(선택 · 이동 불가). 선택 날짜나 그리드의 선택 상태와도 연동되지 않는다 | (표시 전용) | `calendar-sidebar.tsx:24-71` | 날짜 셀은 `div`. `md` 이상 사이드바 또는 모바일 서랍 안에서만 보임 |
| F-039 | 미니 달력 이전 / 다음 달 버튼(6x6 `h-6 w-6` ghost, 12px 아이콘). F-028 과 같은 `goToPrevMonth` · `goToNextMonth` | M / K / T | `calendar-sidebar.tsx:35-40` | **`aria-label` 없음**(아이콘만) |

---

## 7. 그룹 (F-040 ~ F-048) — `features/calendar/calendar-sidebar.tsx`, `shared/ui/color-picker.tsx`

그룹 데이터: `{ id, name, color(Tailwind 클래스 문자열), visible }`. 색 후보는 9종 `bg-red-500 … bg-pink-500`(`shared/constant/color.ts:1-11`). 서버에 이 문자열이 그대로 저장된다(A-7).

| ID | 기능 · 상태 | 조작 (M / K / T) | 근거 | 접근성 · 폭 |
| --- | --- | --- | --- | --- |
| F-040 | 그룹 목록: "그룹" 소제목 + 그룹마다 한 줄(색 칸 16px + 이름 `truncate`). 스크롤은 Radix `ScrollArea` | (표시) | `calendar-sidebar.tsx:191-219` | 목록 영역 `ScrollArea`. 그룹이 0개면 아무것도 표시하지 않는다(빈 상태 문구 없음) |
| F-041 | 표시 토글: 그룹 줄을 누르면 해당 그룹의 일정이 그리드에서 숨겨지거나 나타난다. 서버에 `isVisible` 로 저장(낙관적 갱신) | M 클릭 / K Tab + Enter · Space / T 탭 | `calendar-sidebar.tsx:200-216`, `calendar-widget.tsx:62-67`, `use-calendar.ts:74-79`, `entities/calendar/query.ts:123-145` | 줄은 `<button role='checkbox' aria-checked aria-label={이름}>` |
| F-042 | 그룹 색 표현: 보임 = 그룹 색으로 채운 16px 사각 + 흰 체크(Tick02). 숨김 = 색 없는 테두리 사각(**숨기면 그룹 색이 전혀 보이지 않는다**) | (표시) | `calendar-sidebar.tsx:208-214` | 색 클래스가 `${group.color} text-white` 로 합쳐진다(C-04) |
| F-043 | 그룹 만들기: 소제목 오른쪽 + 버튼(20px) → 대화상자 "새 그룹": 이름 입력(autoFocus, placeholder "그룹 이름", Enter 로 저장), 색 선택(F-047, 기본 `bg-blue-500`), "취소" / "저장". 이름이 공백이면 저장되지 않고 그대로 열려 있음. 저장 시 `createGroup`(서버 검증: 이름 1~50자) → 토스트 "그룹이 생성되었습니다." | M / K(Enter 로 제출) / T | `calendar-sidebar.tsx:151-155,163-173,192-197,223-249`, `entities/calendar/validate.ts:44-47` | `+` 버튼에 `aria-label` **없음**. 대화상자 `sm:max-w-sm`. 이름 입력에 `label` 없음(placeholder 만) |
| F-044 | 그룹 고치기: 그룹 줄 우클릭 → 메뉴 "그룹 수정" → F-043 과 같은 대화상자(제목 "그룹 수정", 현재 이름 · 색 채움). 저장 시 `updateGroup`(이름 · 색) | M 우클릭 / K - / T(길게 누름은 브라우저가 contextmenu 를 내는 환경에서만, 미확인) | `calendar-sidebar.tsx:157-161,182-185,223-249` | **키보드로 메뉴를 열 방법이 없다** |
| F-045 | 그룹 지우기: 메뉴 "그룹 삭제" → 확인 대화상자("그룹을 삭제하시겠습니까?" / "이 그룹에 속한 일정은 그룹 없음 상태가 됩니다." / 취소 · 삭제 destructive) → `deleteGroup`. 낙관적 갱신 없음 | 같음 | `calendar-sidebar.tsx:175-180,251-266`, `entities/calendar/query.ts:148-158` | - |
| F-046 | 그룹 컨텍스트 메뉴: 마우스 좌표(`clientX/Y`)에 `fixed` 로 띄움, 화면 밖으로 안 나가게 left 는 `innerWidth-160`, top 은 `innerHeight-100` 으로 제한. 바깥 `mousedown` 또는 Esc 로 닫힘. 항목 2개(수정 · 삭제, 삭제는 destructive 색) | M 우클릭 | `calendar-sidebar.tsx:84-140` | `role='menu'` / `role='menuitem'`. 화살표 키 이동 없음. C-08 |
| F-047 | 색 선택(ColorPicker): 24px 원형 버튼 9개를 줄바꿈 배치. 선택된 것은 `ring-2 ring-offset-2 ring-foreground`. 그룹 대화상자와 일정 폼 · 편집 팝오버에서 공용. 색을 다시 눌러도 선택 해제되지 않는다 | M / K(Tab) / T | `shared/ui/color-picker.tsx:13-28` | `role='radiogroup'` + 각 `role='radio' aria-checked`, `aria-label` 은 `red` `orange` … (영어 색 이름, `bg-` · `-500` 제거). 화살표 키 이동 없음 |
| F-048 | 그룹 없는 일정 처리: `groupId` 가 빈 문자열이면 어떤 그룹과도 연결되지 않은 일정으로 보고 항상 표시, 색은 `bg-slate-400`. 그룹 삭제 후 일정이 이 상태가 된다 | (자동) | `entities/calendar/types.ts:212`, `use-calendar.ts:74-75`, `calendar-event.tsx:38`, `calendar-grid.tsx:330,365`, `calendar-day-drawer.tsx:34`, `calendar-event-detail.tsx:41` | `bg-slate-400` 하드코딩 5곳(C-04) |

---

## 8. 월 그리드 (F-049 ~ F-062) — `features/calendar/calendar-grid.tsx`, `calendar-cell.tsx`

| ID | 기능 · 상태 | 조작 (M / K / T) | 근거 | 접근성 · 폭 |
| --- | --- | --- | --- | --- |
| F-049 | 그리드 컨테이너: 세로 스크롤(`overflow-auto`), 포커스 가능, 키 입력을 받음. 헤더 줄 + 6주 줄 + 오버레이 대화상자들을 모두 이 안에 렌더 | K: Tab 으로 포커스 | `calendar-grid.tsx:249-254` | `role='grid' aria-label='Calendar' tabIndex=0`, `outline-none`(포커스 링 없음). 높이는 헤더를 뺀 나머지(flex-1) |
| F-050 | 요일 줄: 일 월 화 수 목 금 토(7칸). 일요일 `text-red-500`, 토요일 `text-blue-500`, 나머지 muted. 한 주의 시작은 일요일 | (표시) | `calendar-grid.tsx:255-267`, `shared/lib/i18n.ts:4` | 요일 줄에 `role='row'` / `columnheader` 없음 |
| F-051 | 주 줄 6개: 7열 grid, 칸마다 `border-b border-r`. 줄 최소 높이 = max(100, 28 + (최대 레인 + 1) × 28)px, 4번째 줄에 "더보기"가 있으면 레인 3까지 확보(= 140px). 칸 자체 `min-h-[120px]` 라 실제로는 120px 이상 | (표시) | `calendar-grid.tsx:73-81,271`, `calendar-cell.tsx:43` | `role='row' data-week-row`. C-01 · C-02 |
| F-052 | 날짜 칸: 우측 상단 날짜 숫자(20px 원형 영역, 12px). 칸 전체가 선택 · 드롭 대상 · 더블클릭 대상 | M 클릭 선택 / K 방향키 이동(F-057) / T 탭 선택 | `calendar-cell.tsx:19-62` | `role='gridcell' aria-label='YYYY-MM-DD' aria-selected`. 칸은 Tab 정지점이 아니다(그리드 컨테이너 하나만) |
| F-053 | 오늘 표시: 날짜 숫자가 `bg-primary text-primary-foreground font-semibold` 원. 판정은 브라우저 현지 날짜(`dayjs()`) | (표시) | `calendar-cell.tsx:23,54-58`, `shared/lib/calendar-utils.ts:10` | - |
| F-054 | 주말 색: 칸의 글자색을 일요일 `text-red-500`, 토요일 `text-blue-500` 으로 지정해 날짜 숫자가 상속 | (표시) | `calendar-cell.tsx:47-48` | 하드코딩 색(C-04). 대비는 미확인 |
| F-055 | 다른 달 날짜: 칸 배경 `bg-muted/30`, 숫자 `text-muted-foreground/50`(주말 색을 덮어씀) | (표시) | `calendar-cell.tsx:22,44,52` | - |
| F-056 | 선택 날짜: 칸 클릭 시 선택, 선택 칸은 `bg-primary/5` + `aria-selected`. 시작값은 오늘, "오늘" 버튼도 오늘로 돌린다. **선택 표시가 5% 불투명도 배경뿐이다** | M / T | `calendar-cell.tsx:24,46,50`, `use-calendar.ts:72,101` | `aria-selected` |
| F-057 | 방향키로 선택 날짜 이동: ← → ±1일, ↑ ↓ ±7일. `preventDefault`. 선택 날짜가 현재 월을 벗어나도 월은 바뀌지 않는다(O-09) | K(그리드에 포커스가 있을 때) | `calendar-grid.tsx:93-105` | 포커스는 그리드 컨테이너에 남고 선택 칸으로 옮겨지지 않는다 |
| F-058 | Enter 로 새 일정: 선택 날짜가 있고 선택된 일정이 없을 때 일정 폼(F-075)을 선택 날짜로 연다 | K | `calendar-grid.tsx:106-111` | 선택된 일정이 있으면 동작하지 않는다(O-08) |
| F-059 | 더블클릭으로 새 일정: 칸을 더블클릭하면 그 날짜로 폼을 연다. `[role="button"]` 위(일정 막대 등)에서의 더블클릭은 무시 | M / K - / T(더블 탭, 미확인) | `calendar-cell.tsx:31-34`, `calendar-grid.tsx:114-118` | 터치 대안은 없다. 키보드 대안은 F-058 |
| F-060 | 드롭 대상 하이라이트: 드래그 중 포인터가 올라간 칸은 `bg-primary/10`. 칸마다 `useDroppable({ id: 'cell-YYYY-MM-DD', data })` | (드래그 중) | `calendar-cell.tsx:26-29,45` | C-03 |
| F-061 | Delete / Backspace: 선택된 일정이 있으면 `preventDefault` 후 삭제 확인(F-081)을 연다 | K | `calendar-grid.tsx:84-88` | 포커스가 그리드 안(대화상자 · 팝오버의 입력창 포함, O-07)에 있을 때 |
| F-062 | Esc: 일정 선택 해제 + 상세 팝오버(F-078) 닫기 | K | `calendar-grid.tsx:89-92` | - |

---

## 9. 일정 막대 (F-063 ~ F-072) — `features/calendar/calendar-event.tsx`

주 줄 위에 겹친 절대 배치 층(`pointer-events-none absolute inset-x-0 top-7 bottom-0 overflow-hidden`)에 막대를 그린다. 막대는 `pointer-events-auto`(`calendar-grid.tsx:284-286`). 한 일정이 여러 주에 걸치면 주마다 막대(조각)가 따로 생긴다.

| ID | 기능 · 상태 | 조작 (M / K / T) | 근거 | 접근성 · 폭 |
| --- | --- | --- | --- | --- |
| F-063 | 막대 표시: 높이 24px, 레인 간격 4px, 레인 0~3(최대 4줄). 색 = 그룹 색(없으면 `bg-slate-400`), 글자 흰색 12px 굵게. 시작 조각만 제목을 보이고(이어지는 주의 조각은 빈 막대), 시작 / 끝 조각에만 모서리 둥글림. 일정 개별 색(`event.color`)은 막대에 쓰이지 않는다(O-05) | (표시) | `calendar-event.tsx:38,52-58,68-74,91-98`, `shared/constant/calendar.ts:4-6` | C-01 |
| F-064 | 시간 표시: 종일이 아니고 `startTime` 이 있으면 제목 앞에 시작 시간(흰색 70%). **viewport 900px 이상에서만**(`hidden min-[900px]:inline`), 시작 조각에만 | (표시) | `calendar-event.tsx:93-95` | 사이드바 · AI 패널이 폭을 먹어도 기준은 viewport 라 막대가 좁아도 표시된다 |
| F-065 | 선택: 막대 위 좌클릭 mousedown 으로 해당 일정이 선택 상태가 된다. **막대에 선택 표시가 없다**(`selectedEventId` 를 읽는 스타일 코드가 없음). 선택은 F-058(차단) · F-061(삭제) · F-062 에만 영향 | M mousedown(좌클릭) / K: Tab 으로 막대 포커스는 가능하나 Enter · Space 동작 없음 / T 탭 | `calendar-event.tsx:47-50`, `calendar-grid.tsx:150` | 막대 `role='button' tabIndex=0 aria-label='제목, 시작일[ - 종료일]'`, `outline-none`(포커스 링 없음) |
| F-066 | 드래그 이동: 막대를 끌어 다른 날로 놓으면 시작 · 종료일이 같은 일수만큼 이동(`updateEvent({ startDate, endDate, isAllDay })`). 잡은 위치(막대 안의 몇 번째 칸을 잡았는지, `grabOffset`)를 보정. 드래그 중 원래 막대는 투명도 0.3, 따라다니는 `DragOverlay`(제목 + 그룹 색, 최소폭 120px, 그림자) | M: 5px 이상 움직이면 시작 / K - (키보드 센서 없음) / T: 200ms 길게 누르고(허용 오차 5px) 끌기 | `calendar-grid.tsx:35-38,147-178,191-232,360-371`, `calendar-event.tsx:41-45,57`, `shared/constant/calendar.ts:7-9` | 포인터 충돌 판정 `pointerWithin`. 터치에서 `grabOffset` 이 NaN 이 될 수 있다(O-10, 미확인) |
| F-067 | 양끝 리사이즈: 막대 왼쪽 끝(시작 조각) 또는 오른쪽 끝(끝 조각)의 8px 핸들을 끌면 시작일 또는 종료일만 이동. 시작이 종료보다 늦거나 종료가 시작보다 이르게는 되지 않는다(조용히 무시). 핸들 위에 포인터가 있으면 막대 이동 드래그가 꺼진다 | M / K - / T 같은 센서(핸들 위 `pointerenter` 순서 의존, 미확인) | `calendar-event.tsx:79-90,99-110,115-158`, `calendar-grid.tsx:203-216` | 핸들 `aria-label` 'Resize start' / 'Resize end'(영어). 평소 투명, 막대 hover 때 50%, 핸들 hover 때 100% |
| F-068 | 리사이즈 미리보기: 끄는 동안 대상 칸 기준으로 새 길이의 반투명(60%) 막대를 같은 레인에 그리고 안쪽 가장자리에 흰 세로선. 주를 넘나드는 범위도 주마다 잘라 표시 | (드래그 중) | `calendar-grid.tsx:57-71,326-354` | C-01 · C-05 |
| F-069 | 이동 미리보기: 별도 반투명 막대는 없고 `DragOverlay` + 포인터 아래 칸의 하이라이트(F-060)만 있다. 여러 날짜 일정이라도 놓일 범위 전체가 표시되지는 않는다 | (드래그 중) | `calendar-grid.tsx:176,360-371` | - |
| F-070 | 컨텍스트 메뉴: 막대 우클릭 → 일정 선택 + 좌표에 메뉴(F-071). 우클릭의 기본 메뉴는 막는다 | M 우클릭 / K - / T 길게 누름은 환경 의존(미확인) | `calendar-grid.tsx:126-131`, `calendar-event.tsx:77` | 메뉴는 F-071. 키보드 대안 없음(삭제만 F-061) |
| F-071 | 일정 메뉴 내용: 소제목 "그룹 이동" + 그룹마다 한 줄(색 점 10px + 이름, 현재 그룹이면 비활성 + 오른쪽 `✓` 문자) → `moveEventToGroup`, 구분선, "일정 수정"(편집 팝오버 F-079), "일정 삭제"(삭제 확인 F-081, destructive). 위치 = 마우스 좌표, left 는 `innerWidth-200`, top 은 `innerHeight-300` 으로 제한. 바깥 mousedown · Esc 로 닫힘 | M 클릭 | `features/calendar/calendar-context-menu.tsx:15-88` | `role='menu'` / `menuitem`. 화살표 이동 없음. C-08 |
| F-072 | 더블클릭 상세: 막대를 더블클릭하면 클릭 좌표 근처에 상세 팝오버(F-078) | M / K - / T 더블 탭(미확인) | `calendar-grid.tsx:120-124`, `calendar-event.tsx:78` | 키보드로 상세를 볼 방법이 없다 |

---

## 10. 더보기와 날짜 서랍 (F-073 ~ F-074) — `calendar-grid.tsx:302-324`, `calendar-day-drawer.tsx`

| ID | 기능 · 상태 | 조작 | 근거 | 접근성 · 폭 |
| --- | --- | --- | --- | --- |
| F-073 | "+N개 더보기" 버튼: 한 날의 레인 4줄을 넘는 일정이 있으면 4번째 레인(top = 84px) 자리에 그 칸 폭으로 표시. N = 넘친 일정 수. 4번째 레인의 막대도 넘침에 포함되어 가려진다. 클릭하면 F-074 | M / K / T | `calendar-grid.tsx:302-324`, `shared/lib/calendar-utils.ts:88-112`, `shared/lib/i18n.ts:7` | 그냥 `button`, 텍스트 12px 굵게 muted. C-01 · C-02 |
| F-074 | 날짜 서랍: vaul 바텀 시트. 제목 = `YYYY.MM.DD`, 본문 = 그 날짜에 걸친 일정 한 줄씩(그룹 색 12px 사각 + 제목 + 오른쪽 그룹 이름). 일정이 없으면 "일정이 없습니다." 읽기 전용(눌러도 아무 일 없음). **숨긴 그룹의 일정도 나온다**(BUG-5, 미수정) | 닫기: M 오버레이 · 드래그 / K Esc / T 스와이프 | `calendar-day-drawer.tsx:19-45`, `calendar-grid.tsx:317-319` | 서랍 제목 `DrawerTitle`. 모든 폭에서 바텀 시트 |

---

## 11. 일정 폼 (F-075 ~ F-077) — `features/calendar/calendar-event-form.tsx`

대화상자(`sm:max-w-md`)다. 열려 있을 때만 렌더되며(`if (!open) return null`) 키는 `new-<날짜>` 라 날짜가 바뀌면 새로 마운트된다.

| ID | 기능 · 상태 | 조작 (M / K / T) | 근거 | 접근성 · 폭 |
| --- | --- | --- | --- | --- |
| F-075 | 필드: 제목(autoFocus, placeholder "새 일정"), 설명(textarea 2행), 장소, 종일 체크박스(기본 켜짐), 시작일 · 종료일(`type=date`, 2열), [종일 해제 시] 시작 시간 · 종료 시간(`type=time`, 2열, 기본 09:00 ~ 10:00), 그룹(네이티브 `select`, 기본 첫 그룹), 색 선택(F-047, 선택 해제 불가). 푸터 "취소" outline / "저장" | M / K / T | `calendar-event-form.tsx:89-196`, `shared/constant/date.ts:3-4` | 제목 · 설명 · 장소 · 날짜 · 시간 · 그룹에 `Label htmlFor`. 종일은 `label` 로 감쌈. 그룹 · 설명은 네이티브 `select` / `textarea` 에 클래스를 직접 지정(공용 컴포넌트 아님). 모바일에서 폼이 길어도 대화상자 자체에 스크롤이 없다(O-12) |
| F-076 | 검증: 제목 1~100자, 설명 ≤ 500, 장소 ≤ 200, 날짜 `YYYY-MM-DD`, 시간 `HH:mm`, 시작일 ≤ 종료일, 같은 날이면 시작 시간 < 종료 시간. 실패 시 저장하지 않고 제목 · 종료일 · 종료 시간 필드 아래에 오류 문구 + 해당 입력 `border-destructive`. 문구는 zod 기본 영어 메시지(O-11) | K Enter 제출 **없음**(폼 요소가 아님) | `calendar-event-form.tsx:56-87,104-106,142-144,161-163`, `entities/calendar/validate.ts:5-40` | 오류 문구가 입력과 `aria-describedby` 로 연결되지 않는다. C-11 |
| F-077 | 저장: 통과하면 `addEvent` → 서버 생성(서버 액션도 같은 스키마로 다시 검증) 후 대화상자를 바로 닫음. 종일이면 서버 전송 시 종료일 +1(배타적 종료일), 조회 시 -1 로 되돌려 표시. 성공 토스트 "일정이 생성되었습니다." | M / K Tab + Enter / T | `calendar-event-form.tsx:81-86`, `entities/calendar/api.ts:11-17,71-92` | 취소 / Esc / 오버레이 클릭 / 우상단 X 로 닫으면 입력이 사라진다 |

---

## 12. 편집 팝오버 · 상세 · 삭제 확인 (F-078 ~ F-082)

| ID | 기능 · 상태 | 조작 (M / K / T) | 근거 | 접근성 · 폭 |
| --- | --- | --- | --- | --- |
| F-078 | 일정 상세 팝오버: 클릭 좌표 근처(`fixed`, 폭 w-64, left 는 `innerWidth-280`, top 은 `anchor.y + 8` 과 `innerHeight-250` 중 작은 값). 내용: 그룹 색 사각(일정 개별 색이 있으면 그 색) + 제목, 날짜(`YYYY.MM.DD`, 여러 날이면 `a - b`), 시간(`HH:mm - HH:mm` 또는 "종일"), 그룹 이름, 장소, 설명, 상태(확정 / 미정 / 취소됨). 읽기 전용. 바깥 mousedown · Esc 로 닫힘 | 열기 F-072 | `calendar-event-detail.tsx:16-75` | `role` 없음(일반 `div`). C-08 |
| F-079 | 편집 팝오버(일정 수정): 컨텍스트 메뉴 "일정 수정"(F-071)에서만 열림, 클릭 좌표 근처(`fixed`, 폭 w-72, left 는 `innerWidth-300`, top 은 `anchor.y + 8` 과 `innerHeight-400` 중 작은 값). 필드: 제목(autoFocus, Enter 로 저장), 설명, 장소, 시작일 · 종료일, 그룹(색 원 버튼 나열, 선택은 링), 색 선택(F-047). "취소" / "저장" sm. **시간 · 종일 · 상태는 편집하지 않고 기존 값을 유지**. 저장 시 `updateEvent`, 실패 시 오류 표시 | M / K(Tab) / T | `calendar-event-edit-popover.tsx:19-172` | 그룹 원 버튼에 `aria-label` · 이름 없음. 종료일 오류는 빨간 테두리만(문구 없음). 바깥 mousedown · Esc 로 닫힘 |
| F-080 | 일정 폼의 수정 모드: `CalendarEventForm` 은 `editingEvent` 로 수정도 지원하지만 그리드가 `editingEvent` 를 항상 `null` 로만 둬서 **화면에서 도달할 수 없다**(죽은 경로). 수정 UI 는 F-079 뿐 | - | `calendar-grid.tsx:45,108,115,373`, `calendar-event-form.tsx:81-83,93` | O-13 |
| F-081 | 삭제 확인 대화상자: 제목 "일정을 삭제하시겠습니까?" + 설명 "이 일정은 영구적으로 삭제됩니다." + "취소" outline / "삭제" destructive. 진입: Delete · Backspace 키(F-061), 컨텍스트 메뉴 "일정 삭제"(F-071). 확인 시 `deleteEvent`(낙관적 제거, 선택 해제) + 토스트 "일정이 삭제되었습니다." | M / K / T | `calendar-delete-dialog.tsx:14-34`, `calendar-grid.tsx:139-145`, `use-calendar.ts:95-98` | 대화상자 `sm:max-w-sm`. Radix 포커스 트랩 |
| F-082 | 이동 · 리사이즈 · 그룹 이동 · 수정의 실패: 낙관적으로 바뀐 캐시를 되돌리고 토스트 "일정 수정 실패: …". 성공 토스트는 없다 | (자동) | `entities/calendar/query.ts:60-84` | - |

---

## 13. 내보내기 (F-083 ~ F-086) — `features/calendar/calendar-export.tsx`, `caldav-profile-dialog.tsx`

| ID | 기능 · 상태 | 조작 (M / K / T) | 근거 | 접근성 · 폭 |
| --- | --- | --- | --- | --- |
| F-083 | 내보내기 섹션: 데스크톱 사이드바 맨 아래(구분선 + 소제목 "내보내기" + 버튼 2개). 구독 정보(`useCalendarSubscription`)가 로드됐을 때만 나온다. 구독이 없으면 서버 액션이 자동 생성. 로드 실패 시 섹션이 조용히 사라진다. 모바일 서랍에는 없다 | - | `calendar-widget.tsx:43,106-113`, `calendar-export.tsx:18-54`, `entities/calendar/api.ts:149-158` | `md` 미만에서 접근 경로가 없다(O-06) |
| F-084 | "CalDAV 프로필 저장" outline sm 버튼 → 대화상자(F-085). `caldavUrl` 이 있을 때만 표시 | M / K / T | `calendar-export.tsx:28-32` | 버튼 `w-full text-xs` |
| F-085 | CalDAV 프로필 대화상자(`sm:max-w-md`): 캘린더 이름(기본 구독 이름 또는 "내 캘린더"), 설명(선택), 서버 주소(읽기 전용, URL 의 호스트를 `caldav.hyns.dev` 로 치환해 표시), 비밀번호(토큰)(읽기 전용, **토큰 원문을 그대로 표시**, mono). "취소" / "저장"(이름이 공백이면 비활성). 저장하면 `.mobileconfig`(Apple 프로필 XML)를 Blob 으로 만들어 다운로드하고 닫음. 닫았다 다시 열어도 입력값은 유지된다(컴포넌트가 계속 마운트) | M / K / T | `caldav-profile-dialog.tsx:119-181`, `shared/constant/caldav.ts` | 이름 · 설명에 `Label htmlFor`. 서버 주소 · 토큰 `Label` 은 `htmlFor` 없음. 복사 버튼 없음 |
| F-086 | ".ics 파일 다운로드" outline sm 링크 버튼: `<a href={icsUrl} download='calendar.ics'>`. `icsUrl` 이 있을 때만 표시. 외부 출처 URL 이면 `download` 속성이 무시될 수 있다(미확인) | M / K / T | `calendar-export.tsx:34-40` | 버튼 `asChild` 로 `a` 렌더 |

---

## 14. AI (F-087 ~ F-099) — `widgets/ai-chat/ai-chat-widget.tsx`, `features/ai-chat/*`

| ID | 기능 · 상태 | 조작 (M / K / T) | 근거 | 접근성 · 폭 |
| --- | --- | --- | --- | --- |
| F-087 | 노출 조건: `/api/ai/providers` 응답에 `status === 'active'` 인 프로바이더가 1개 이상일 때만 토글 버튼(F-033)과 패널이 존재. 프로바이더 조회 실패(재시도 없음) · 활성 없음이면 AI 흔적이 화면에 전혀 없다 | (자동) | `calendar-widget.tsx:39-40,125,130`, `entities/ai/query.ts:14-19`, `entities/ai/types.ts:6-10` | - |
| F-088 | 패널 열기 · 닫기: 토글 버튼 또는 패널 헤더 X 버튼. 패널은 열릴 때 마운트되고 닫으면 언마운트되어 **대화 내용 · 선택한 프로바이더 · 모델 · 너비가 사라진다** | M / K / T | `calendar-widget.tsx:130`, `ai-chat-panel.tsx:104-106` | 패널 `<aside aria-label='AI 어시스턴트'>`, 닫기 `aria-label='닫기'` |
| F-089 | 패널 배치: 캘린더 본문 오른쪽에 인라인으로(오버레이 아님) 붙는 `aside`(왼쪽 선, `bg-background`, 높이 전체), 폭 `style={{ width }}` px 기본 400, 범위 320~640. 본문이 그만큼 좁아진다. 헤더(제목 + 선택기 + 새로고침 + 닫기), 스크롤 메시지 영역, 하단 입력줄 | - | `ai-chat-panel.tsx:75-117`, `shared/constant/ai.ts:15-17` | **폭 분기가 없다**: 모바일에서도 320px 이상을 차지한다(O-15) |
| F-090 | 폭 조절: 패널 왼쪽 가장자리의 4px 세로 막대를 끌면 `window.innerWidth - clientX` 로 폭 설정(320~640 고정). hover 시 `bg-primary/40`, `cursor-col-resize`. 포인터 캡처 사용. 영속 저장 없음 | M 끌기 / K - / T 끌기(`pointer` 이벤트) | `ai-chat-panel.tsx:54-67,76-83`, `ai-chat-widget.tsx:50` | `role='separator' aria-label='패널 크기 조절'`. `aria-valuenow` · 키보드 조절 없음. 패널이 화면 오른쪽 끝에 붙어 있다는 가정(C-09) |
| F-091 | 프로바이더 선택: 활성 프로바이더가 2개 이상일 때만 표시. outline xs 버튼(현재 이름 + 아래 화살표) → 팝오버 목록(현재 항목에 체크). 선택하면 모델 선택이 초기화(첫 모델). 프로바이더 종류 codex · anthropic · ollama | M / K / T | `ai-chat-provider-select.tsx:17-47`, `ai-chat-panel.tsx:87`, `ai-chat-widget.tsx:40-44,52-55` | 버튼 `aria-label='모델 제공자'`. 팝오버 항목은 `button`(role option 아님). 폭 w-40 |
| F-092 | 모델 선택: 모델이 1개 이상일 때만 표시. F-091 과 같은 형태(폭 w-56). 모델 목록 조회 실패 · 로딩 중에는 표시 없음 | M / K / T | `ai-chat-model-select.tsx:17-47`, `ai-chat-panel.tsx:88`, `entities/ai/query.ts:21-26` | 버튼 `aria-label='모델'` |
| F-093 | 모델 목록 새로고침: 모델이 있으면 ghost 아이콘 버튼(진행 중 아이콘 회전 + 비활성), 모델이 0개면 "모델 목록 갱신" outline xs 라벨 버튼. 성공하면 모델 목록 재조회, 실패 시 토스트(서버 메시지). 모델 로딩 중에는 숨김 | M / K / T | `ai-chat-panel.tsx:89-103`, `ai-chat-widget.tsx:57-60,92`, `entities/ai/query.ts:28-37` | 아이콘 버튼 `aria-label='모델 목록 갱신'`. **테스트가 기대는 계약**(T-01) |
| F-094 | 메시지 입력: textarea(1행, 최대 높이 max-h-32, 자동 확장 없음, placeholder "일정에 대해 물어보세요"). Enter = 전송, Shift+Enter = 줄바꿈. 공백뿐이거나 스트리밍 중이면 전송 안 함. 전송 후 입력 비움 | M / K / T | `ai-chat-input.tsx:15-54` | textarea `aria-label` 있음. **IME 조합 중 Enter 처리가 없다**(O-16) |
| F-095 | 전송 버튼: 입력이 비면 비활성. 스트리밍 중에는 같은 자리에 "중지" 사각 아이콘 버튼(outline)으로 바뀐다 | M / K / T | `ai-chat-input.tsx:43-51` | `aria-label` '보내기' / '중지'. 두 버튼 모두 `size='icon-sm'` |
| F-096 | 대화 표시: 사용자 메시지 오른쪽 정렬(`bg-primary text-primary-foreground`), 어시스턴트 왼쪽(`bg-muted`), 최대폭 85%, 줄바꿈 유지 · 단어 깨짐 허용. 응답 시작 전(빈 내용)에는 "생각하는 중…"(muted). 새 메시지마다 맨 아래로 자동 스크롤. 비어 있으면 "일정에 대해 무엇이든 물어보세요."(가운데 muted). 마크다운 렌더링 없음 | (표시) | `ai-chat-message.tsx:12-27`, `ai-chat-panel.tsx:69-72,109-115` | 메시지 key 가 index. 라이브 영역(`aria-live`) 없음 |
| F-097 | 스트리밍: SSE(`text/event-stream`)로 `delta` 이벤트를 받아 마지막 어시스턴트 메시지에 이어 붙임. `done` 이벤트로 종료. 컨텍스트는 오늘 기준 과거 12개월 ~ 미래 12개월 일정 전부 + 그룹 + 오늘 날짜를 시스템 메시지로 첨부 | (자동) | `entities/ai/api.ts:74-118`, `entities/ai/context.ts:34-46`, `widgets/ai-chat/ai-chat-widget.tsx:34-37,62-80`, `shared/constant/ai.ts:12-13` | - |
| F-098 | 취소: 스트리밍 중 "중지" 버튼 → AbortController 로 중단. 이미 받은 부분 응답은 남고 오류 토스트도 없다. 패널을 닫아도 중단 처리 코드는 없다(미확인, O-17) | M / K / T | `entities/ai/query.ts:47-66`, `ai-chat-widget.tsx:75-77` | - |
| F-099 | 오류: 스트림 시작 전 오류 응답 · SSE `error` 이벤트 · 네트워크 오류는 마지막의 빈 어시스턴트 말풍선을 지우고 토스트(서버 메시지 또는 "AI 응답에 실패했습니다."). 중단(AbortError)은 조용히 무시 | (자동) | `ai-chat-widget.tsx:75-79`, `entities/ai/context.ts:54-58`, `entities/ai/api.ts:83-111` | - |

---

## 15. 로딩 · 빈 · 오류 상태 (F-100 ~ F-104)

| ID | 기능 · 상태 | 근거 | 비고 |
| --- | --- | --- | --- |
| F-100 | 서버 초기 로딩: `CalendarLoading` — 상단 높이 40px 줄(`h-10 border-b`) + 7열 × 6행(42칸) `animate-pulse bg-muted/20` 칸, 칸마다 작은 회색 막대(숫자 자리). **실제 화면의 사이드바 · 헤더 · 요일 줄 구조와 다르다** | `features/calendar/calendar-loading.tsx:5-16`, `app/(app)/calendar/page.tsx:20` | 로딩이 끝나면 레이아웃이 크게 바뀐다(O-18) |
| F-101 | 월 이동 로딩: 표시 없음(F-034) | `calendar-widget.tsx:41` | BUG-7 |
| F-102 | 빈 상태: 일정이 없어도 그리드는 그대로 보이고 안내 문구는 없다. `CalendarEmpty`("일정이 없습니다.")는 정의돼 있으나 어디에서도 쓰이지 않는다. 날짜 서랍(F-074)은 자체 빈 문구를 가진다 | `features/calendar/calendar-empty.tsx`, `calendar-day-drawer.tsx:40` | 미사용 컴포넌트(O-19) |
| F-103 | 오류 상태: `CalendarError`("데이터를 불러올 수 없습니다." + "다시 시도")는 정의만 있고 쓰이지 않는다. 실제 오류 표현은 토스트(F-003), 에러 경계(F-035), 서버 컴포넌트 예외(Next 기본 오류 화면 — `error.tsx` 가 없다) | `features/calendar/calendar-error.tsx`, `app/` 에 `error.tsx` 없음 | O-19 |
| F-104 | 그룹 · 일정 변경 중 비활성 · 진행 표시: 없다(저장 버튼에 pending 상태 표시 없음, 대화상자는 바로 닫힘) | `calendar-event-form.tsx:86`, `calendar-sidebar.tsx:172` | - |

---

## 16. 깨지면 안 되는 구현 의존

모양을 바꾸다 조용히 깨질 수 있는 결합이다. 구현자는 이 절을 모양 변경 전에 읽고, 리뷰어는 해당 파일 diff 마다 대조한다.

| ID | 결합 | 근거 | 깨지는 조건 · 결과 |
| --- | --- | --- | --- |
| C-01 | **레인 수식**: 막대 `top = lane × (EVENT_HEIGHT 24 + EVENT_GAP 4)`px, 높이 24px. 더보기 버튼 `top = (MAX_VISIBLE_LANES 4 − 1) × 28 = 84px`, 높이 24px, `lineHeight` 24px. 리사이즈 미리보기도 같은 수식. 주 줄 높이 `max(100, 28 + (maxLane+1) × 28)` 도 같은 상수 | `shared/constant/calendar.ts:4-6`, `calendar-event.tsx:53`, `calendar-grid.tsx:73-81,302-316,335` | 막대 높이 · 간격을 토큰이나 클래스로 바꾸면 줄 높이와 어긋나 겹치거나 잘린다. `calendar-event.tsx` 가 `EVENT_GAP` `EVENT_HEIGHT` 를 다시 export 해 `calendar-grid.tsx:23` 이 그 경로로 import 한다 |
| C-02 | **날짜 숫자 줄과 층 시작 오프셋**: 층이 `top-7`(= 28px). 이는 칸 패딩 `p-0.5`(2px) + 날짜 줄 `h-6`(24px) + 여유 2px 와 `getMinHeight` 의 `28` 이 맞물린 값. 층은 `overflow-hidden bottom-0` 이라 넘치는 막대는 잘린다 | `calendar-grid.tsx:81,284`, `calendar-cell.tsx:43,52` | 날짜 줄 높이 · 칸 패딩 · 폰트 크기를 바꾸면 막대가 날짜 숫자를 가리거나 사이가 벌어진다. 28 이 두 곳에 숫자로 박혀 있다 |
| C-03 | **열 폭 수식**: `left = calc(startCol × 14.2857% + 1px)`, `width = calc(span × 14.2857% − 2px)`(1px 보정). `COLUMN_WIDTH_PERCENT` 는 100/7 의 근사. 막대 층의 폭이 주 줄 전체 폭과 같고(`inset-x-0`) 7열이 균등하며 열 사이 gap · 주 줄 padding 이 없다는 전제 | `shared/constant/calendar.ts:3`, `calendar-event.tsx:54-55`, `calendar-grid.tsx:312-313,336-337` | 열 구분선 두께 · 주 줄 좌우 패딩 · 주차 번호 열 · 비균등 열 추가 시 막대와 칸이 어긋난다. `border-r` 1px 은 보정에 포함돼 있지 않다 |
| C-04 | **서버가 주는 색 클래스 문자열**: 그룹 `color` 는 `bg-red-500` 등 9종 Tailwind 클래스 이름이 그대로 서버에 저장 · 반환된다. 이 문자열을 `cn(..., group.color)` 로 클래스에 붙인다. Tailwind 가 해당 클래스를 만들려면 소스 어딘가에 리터럴이 있어야 하며(`shared/constant/color.ts` 가 담당) 그 파일이 스캔 대상에서 빠지면 색이 사라진다. 가짜 기본값 `bg-slate-400` 이 5곳에 하드코딩. 그룹 칸 `${color} text-white` 합성 | `shared/constant/color.ts:1-11`, `calendar-sidebar.tsx:208-214`, `calendar-context-menu.tsx:63`, `calendar-event-edit-popover.tsx:152`, `shared/ui/color-picker.tsx:23`, `calendar-grid.tsx:330,365`, `calendar-event.tsx:38`, `calendar-day-drawer.tsx:34`, `calendar-event-detail.tsx:41` | 표시를 토큰 매핑으로 바꿀 때 서버에 이미 있는 9종 외 값(옛 데이터 · 외부 CalDAV 가 쓴 값)에 대한 폴백이 없으면 색이 사라진다(미확인: 실제 저장 값 분포). 저장 값은 바꾸지 않는다(A-7) |
| C-05 | **`data-week-row` 셀렉터**: 드래그 시작 시 `activatorEvent.target.closest('[data-week-row]')` 로 주 줄을 찾아 폭 / 7 으로 잡은 열을 계산한다(`grabOffset`). 속성이 없으면 `grabOffset` 이 0 으로 고정된다 | `calendar-grid.tsx:167-174,271` | 주 줄 요소의 속성 제거 · 래퍼 추가로 `closest` 가 다른 요소에 닿거나, 줄 폭이 7등분이 아니면 잡은 위치 보정이 틀어진다 |
| C-06 | **dnd-kit id · data 형태**: `DndContext id='calendar-dnd'`(하이드레이션 id 고정), 충돌 판정 `pointerWithin`. 이동 드래그 `id = event-<eventId>-<weekIndex>-<startCol>`, data `{ type:'move', dragType:'move', event, startCol, span, weekIndex }`. 리사이즈 `id = resize-start|resize-end-<eventId>-<weekIndex>-<startCol>`, data `{ type, dragType:'resize', event, weekIndex, startCol, span, lane, edge }`. 드롭 칸 `id = cell-<YYYY-MM-DD>`, data `{ date, dayIndex, weekIndex }`. `onDragStart/Over/End` 가 `data.dragType`, `weekIndex`, `startCol`, `dayIndex` 를 직접 읽는다. 막대 key 는 `${eventId}-${주 인덱스}` | `calendar-grid.tsx:35-38,147-238,241-248,286`, `calendar-event.tsx:42-43,127-138`, `calendar-cell.tsx:26-29`, `entities/calendar/types.ts:59-85` | 컴포넌트 교체 · 래퍼 도입으로 draggable 이 리마운트되거나 id 가 바뀌면 드래그가 끊긴다. 센서 활성화 조건(5px, 200ms/5px)도 같은 곳 |
| C-07 | **포인터 이벤트 순서**: ① 막대 `mousedown` → `selectEvent`(좌클릭만). ② 리사이즈 핸들 `pointerenter/leave` 가 상위 막대의 `useDraggable({ disabled })` 를 토글 — 핸들 위에서는 막대 드래그를 끄고 핸들 드래그만 활성. ③ 핸들 `onClick` 은 `stopPropagation`. ④ 막대 더블클릭 `stopPropagation` 후 상세. ⑤ 칸 더블클릭은 `closest('[role="button"]')` 가 있으면 무시. 막대에 `role='button'` 을 빼거나 핸들을 막대 밖으로 옮기면 ⑤ 가 깨지고, 핸들 hover 이벤트가 바뀌면 ② 가 깨진다 | `calendar-event.tsx:44,47-50,78,126-155`, `calendar-cell.tsx:31-34`, `calendar-grid.tsx:120-124` | 막대 요소를 다른 컴포넌트(버튼 · 툴팁 트리거 등)로 감싸면 `{...listeners}` `{...attributes}` 의 `role` `tabIndex` 가 덮이거나 이중으로 붙을 수 있다 |
| C-08 | **좌표 기반으로 띄우는 메뉴 · 팝오버**: 일정 컨텍스트 메뉴, 그룹 컨텍스트 메뉴, 상세 팝오버, 편집 팝오버는 모두 `position: fixed` + `left/top` 에 마우스 `clientX/Y` 를 쓰고, 화면 밖으로 안 나가도록 **크기를 가정한 상수**로 자른다(메뉴 200/300, 그룹 메뉴 160/100, 상세 280/250, 편집 300/400). 바깥 닫기는 `document` 의 `mousedown` + `keydown(Escape)` 리스너를 직접 건다 | `calendar-context-menu.tsx:19-37,48-51`, `calendar-sidebar.tsx:93-107,116-119`, `calendar-event-detail.tsx:20-36,56-60`, `calendar-event-edit-popover.tsx:41-55,89-91` | 크기가 바뀌면 clamp 수가 틀려 화면 밖으로 나간다(편집 팝오버는 이미 400px 을 넘을 수 있어 하단이 잘릴 가능성, 미확인). Radix Popover / ContextMenu 로 바꾸면 `fixed` 좌표 가정 · 바깥 닫기 순서(편집 팝오버가 컨텍스트 메뉴 닫힘 직후 열림)를 다시 맞춰야 한다. 조상에 `transform` · `filter` · `backdrop-filter` 가 있으면 `fixed` 의 기준이 바뀐다 |
| C-09 | **AI 패널 폭 조절 수식**: `width = window.innerWidth − event.clientX` 는 패널의 오른쪽 끝이 viewport 오른쪽 끝에 붙어 있다는 가정이다. 패널 오른쪽에 다른 요소(스크롤바 · 여백 · 다른 패널)가 생기면 조절 중 패널이 튄다. 폭은 px 인라인 스타일 | `ai-chat-panel.tsx:59-62,75`, `ai-chat-widget.tsx:50` | 패널 모양을 카드형 · 오버레이로 바꾸면 수식이 틀어진다 |
| C-10 | **그리드 키 처리 위치**: 키 처리가 `role='grid'` 컨테이너의 `onKeyDown` 하나이고, 일정 폼 · 상세 · 편집 팝오버 · 삭제 대화상자 · 서랍이 **그리드 DOM 또는 React 트리 안**에 있다(Radix Portal 도 React 이벤트는 위로 전파). 따라서 이 오버레이들의 입력창 키 입력이 그리드 핸들러에도 도달한다(O-07). 오버레이를 그리드 밖으로 옮기면 동작이 달라진다(좋은 쪽이지만 기능 회귀 점검 필요) | `calendar-grid.tsx:83-112,249-254,373-396` | 의도하지 않은 동작 변화 |
| C-11 | **오류 필드 이름**: 폼 오류는 zod `issue.path[0]` 를 키로 `errors.title` `errors.endDate` `errors.endTime` 만 읽는다. 스키마의 `path` 를 바꾸면(`validate.ts:27,38`) 문구가 안 보인다. 오류 문구는 zod 영어 기본문 | `calendar-event-form.tsx:70-79`, `calendar-event-edit-popover.tsx:69-78`, `entities/calendar/validate.ts` | - |
| C-12 | **조회 범위와 그리드 규칙**: 그리드는 해당 달 1일이 속한 주의 일요일부터 6주 42일. 조회 범위 `getMonthGridRange` 가 같은 규칙. 일요일 시작은 `dayjs` 기본 로케일에 기댄다(`startOf('week')`). 요일 이름 배열(`일 월 …`)이 일요일부터라는 전제도 `i18n` 에 있다. 주 시작 요일 변경은 이 셋을 같이 바꿔야 한다 | `shared/lib/calendar-utils.ts:15-38`, `shared/lib/i18n.ts:4`, `tests/features/calendar/lib/grid-range.test.ts`, `calendar-utils.test.ts:86` | 조회 누락 · 요일 어긋남 |
| C-13 | **`isAllDay` 와 종료일 변환**: 종일 일정은 서버로 보낼 때 종료일 +1, 받을 때 -1. 이동 · 리사이즈 · 편집 팝오버가 `updateEvent` 에 `isAllDay` 를 **반드시 같이 보낸다**. 빠뜨리면 하루 짧게 저장된다(BUG-6) | `entities/calendar/api.ts:11-17,94-110`, `calendar-grid.tsx:211,214,224`, `calendar-event-edit-popover.tsx:65` | 화면 변경 중 `updateEvent` 호출부를 줄이거나 바꿀 때 |
| C-14 | **전역 border 색과 `tabular-nums`**: 색 지정 없는 `border-b` `border-r` `border`, `divide` 류가 `globals.css` 의 `* { border-border }` 에 기댄다. 새 테마 CSS 에 같은 기본 border 색 규칙이 없으면 선이 `currentColor`(검은색)로 나온다. 숫자 정렬(`tabular-nums`)도 같은 위치. Sharpening 쪽에서 같은 역할의 규칙이 있는지는 미확인 | `app/globals.css:119-124` | 구분선 색 회귀 |
| C-15 | **셸 높이 체인**: `Calendar` 루트 `h-screen overflow-hidden`(`h-full w-full` + className), 본문 `flex flex-1 flex-col overflow-hidden`, 그리드 `flex-1 overflow-auto`. 한 단계라도 `min-h-0` 없이 바뀌면 그리드가 안쪽 스크롤이 되지 않고 페이지가 늘어난다. AI 패널은 `h-full shrink-0` | `calendar.tsx:62`, `calendar-widget.tsx:104,122`, `calendar-grid.tsx:252`, `ai-chat-panel.tsx:75` | 레이아웃 붕괴 |
| C-16 | **테스트가 찾는 라벨 · 역할 · 문구**: T-01 참고. `AI_LABEL.refreshModels`("모델 목록 갱신") 가 아이콘 버튼의 `aria-label` 이고, 모델이 없을 때는 같은 문구가 보이는 텍스트다. 같은 문구를 가진 요소가 하나뿐이어야 `getByLabelText` 가 통과한다(툴팁 · sr-only 로 같은 문구를 한 번 더 넣으면 다중 일치 오류) | `tests/features/ai-chat/ai-chat-panel.test.tsx:40,49,57`, `ai-chat-panel.tsx:89-103` | 테스트 실패 |
| C-17 | **고정된 i18n 문구와 키 일치**: 화면 문구는 `ko` 단일 로케일 객체이고 `ko` / `en` / `ja` 가 같은 키 집합이어야 하는 테스트가 있다. 키를 추가 · 삭제하면 세 객체를 함께 고쳐야 한다 | `shared/lib/i18n.ts`, `tests/features/calendar/lib/i18n.test.ts:8-22` | 테스트 실패 |
| C-18 | **`DragOverlay` 위치**: `DragOverlay` 가 스크롤 컨테이너(`overflow-auto`) 안에 있고 `position: fixed` 로 포인터를 따라간다. 조상 요소에 `transform` · `filter` · `perspective` · `will-change: transform` · `contain` · `backdrop-filter` 가 붙으면 오버레이가 어긋난다 | `calendar-grid.tsx:249-254,360-371` | 드래그 잔상 위치 오류 |
| C-19 | **포커스 · 접근성 이름 영문 하드코딩**: 헤더 `aria-label` 'Calendar navigation' 'Toggle sidebar' 'Previous month' 'Next month', 그리드 'Calendar', 리사이즈 핸들 'Resize start' 'Resize end', 칸 `aria-label` = 날짜 문자열, 막대 `aria-label` = `제목, 시작일[ - 종료일]`. 테스트는 이 이름을 찾지 않으나 외부 자동화 · 스크린리더 사용자가 이 이름에 기댈 수 있다 | `calendar-header.tsx:24,27,42,45`, `calendar-grid.tsx:251`, `calendar-event.tsx:67,152`, `calendar-cell.tsx:40` | 이름 변경 시 접근성 회귀 점검 |

---

## 17. 화면에 기대는 테스트

실행 결과(읽기용 확인): `bun test` 109 pass / 0 fail, 11개 파일(테스트 환경 happy-dom, `bunfig.toml` 의 preload `tests/setup.ts`). 이 목록의 판단은 코드 읽기와 이 실행 결과를 합친 것이다.

| ID | 파일 | 단언 | 재디자인으로 깨질 수 있는 지점 |
| --- | --- | --- | --- |
| T-01 | `tests/features/ai-chat/ai-chat-panel.test.tsx` (DOM 을 렌더하는 **유일한** 테스트) | ① 모델 목록이 있어도 `getByLabelText('모델 목록 갱신')` 가 요소를 찾고 클릭하면 `onRefreshModels` 1회 호출. ② 모델 목록이 비면 `getByText('모델 목록 갱신')` 로 버튼을 찾아 클릭. ③ 갱신 중에는 같은 라벨 요소가 `HTMLButtonElement.disabled === true` | `AiChatPanel` 의 props 이름 · 개수(모든 필드를 `buildProps` 가 채움), 아이콘 버튼의 `aria-label`, 라벨 버튼의 텍스트, 실제 `<button disabled>`(Sharpening 버튼이 `disabled` 대신 `aria-disabled` 나 loading 속성만 쓰면 ③ 실패), 중복 라벨 금지(C-16). 또 이 테스트가 `@sharpening/shadcn/components/*` 를 bun · happy-dom 환경에서 import 할 수 있어야 한다(ESM · `'use client'` · CSS import 여부 미확인) |
| T-02 | `tests/features/calendar/lib/calendar-utils.test.ts` | 순수 함수: `getMonthDays` 42일 · 일요일 시작, `computeWeekLayouts` 레인 · overflow · `isStart/isEnd`, `isToday` 등 | 화면과 무관하나 C-01 의 `MAX_VISIBLE_LANES`(4) · 주 시작 요일을 바꾸면 깨진다. "5개 이상 이벤트는 overflow" 단언 |
| T-03 | `tests/features/calendar/lib/grid-range.test.ts` | `getMonthGridRange` 가 6주 그리드와 정확히 일치 | 그리드 주 수(`WEEKS_IN_GRID`) 변경 시 |
| T-04 | `tests/features/calendar/lib/i18n.test.ts` | `ko`/`en`/`ja` 키 집합 동일, `more()` 형식, 문자열 비어 있지 않음 | 문구 키 추가 · 삭제(C-17) |
| T-05 | `tests/features/calendar/lib/event-schema.test.ts` | `eventFormSchema` 검증(제목 · 날짜 · 시간 · status) | 폼 오류 키(C-11) |
| T-06 | `tests/entities/calendar/api.test.ts`, `tests/entities/ai/*.test.ts`, `tests/features/calendar/lib/mock-calendar-service.test.ts`, `tests/shared/lib/utils.test.ts`, `tests/mock/*`, `tests/setup.ts` | 서버 액션 요청 본문 · AI 컨텍스트 · SSE 파서 · 타입 파서 · `cn` 병합 · 가짜 서비스. DOM 과 무관 | 화면 변경으로는 깨지지 않는다. `cn`(`tailwind-merge`)의 동작을 바꾸는 유틸 교체만 영향 |

화면(컴포넌트) 테스트가 거의 없어서 기능 회귀는 이 문서의 목록과 실제 화면 확인으로 점검해야 한다. 아래는 회귀 점검용 수동 시나리오 후보다(추가 테스트를 만들라는 뜻이 아니라 점검 대상).

- 일정 막대 드래그 이동 · 양끝 리사이즈 · 주를 넘나드는 이동(C-05 ~ C-07).
- 더블클릭 생성 · Enter 생성 · 편집 팝오버 저장 · 삭제 확인 · 그룹 이동.
- 그룹 만들기 · 고치기 · 지우기 · 표시 토글, 숨긴 그룹의 일정이 사라지는지.
- 4개 넘는 일정이 있는 날의 "+N개 더보기" 와 막대 겹침(C-01 · C-02).
- 380px 폭에서 모바일 서랍, 헤더 햄버거, AI 패널.

---

## 18. 눈에 띈 결함 · 어색한 점 (보고만 한다)

실행으로 재현한 것이 아니라 코드를 읽고 추정한 항목이 많다. 확정은 "추정" 이 없는 것만이다.

| ID | 내용 | 근거 |
| --- | --- | --- |
| O-01 | 서버가 "오늘" 을 `new Date().toISOString().slice(0,10)`(UTC)로 계산해 클라이언트에 `today` 로 준다. 한국 시간 0~9시에는 어제로 시작해 선택 날짜 · "오늘" 버튼 · 초기 달이 어제 기준이 되지만, 오늘 표시 원(F-053)은 브라우저 현지 날짜를 써서 서로 어긋난다 | `app/(app)/calendar/page.tsx:11`, `use-calendar.ts:69-72`, `shared/lib/calendar-utils.ts:10` |
| O-02 | `Toaster` 가 `theme` 속성 없이 `sonner` 에서 직접 쓰여 next-themes 와 연결되지 않는다. 다크 모드에서도 토스트가 라이트로 보일 가능성(추정) | `app/layout.tsx:68` |
| O-03 | 화면에 테마 선택 UI 가 없다. `d` 단축키를 모르면 테마를 바꿀 방법이 OS 설정뿐 | `shared/ui/theme-provider.tsx` |
| O-04 | 월 이동 중 로딩 표시가 없고 새 달 데이터가 오기 전 `initialEvents`(처음 달 일정)로 대체된다(BUG-7). 같은 달 안의 겹치는 날짜는 잠깐 맞게 보일 수 있으나 그 외는 빈 그리드 | `calendar-widget.tsx:41` |
| O-05 | 일정 개별 색(`event.color`)을 폼 · 편집 팝오버에서 고르고 상세 팝오버 점에는 반영되지만 **막대 색에는 반영되지 않는다**(항상 그룹 색). 색을 한 번 고르면 해제할 방법도 없다 | `calendar-event.tsx:38`, `calendar-event-detail.tsx:41`, `shared/ui/color-picker.tsx` |
| O-06 | 내보내기(CalDAV · ICS)가 `md` 미만에서 접근 불가: 모바일 서랍의 `CalendarSidebar` 에는 `children`(내보내기)이 없다 | `calendar-widget.tsx:105-120` |
| O-07 | 그리드 `onKeyDown` 이 일정 폼 · 편집 팝오버 · 삭제 대화상자 등 안의 입력창 키까지 받는다. 일정을 한 번 선택한 뒤(우클릭 포함) 편집 팝오버 제목 입력에서 Backspace 를 누르면 글자 지우기 대신 삭제 확인 대화상자가 뜰 수 있고, 방향키는 입력 커서 이동 대신 선택 날짜를 움직이며(`preventDefault`), 일정 폼에서 Enter 는 `preventDefault` 된다(추정, 실행 미확인) | `calendar-grid.tsx:83-112,249-254,373-396` |
| O-08 | 일정을 한 번 선택하면 `selectedEventId` 가 Esc · 삭제 전까지 남는다. 그 사이 빈 칸을 클릭해도 일정 선택은 풀리지 않아 Enter 로 새 일정이 열리지 않고(`!selectedEventId` 조건), Delete 는 눈에 안 보이는 선택 일정을 삭제 확인으로 이끈다. 막대에는 선택 표시가 없다(F-065) | `calendar-grid.tsx:84-88,106`, `calendar-event.tsx:47-50`, `calendar-cell.tsx:50` |
| O-09 | 방향키로 선택 날짜를 현재 월 밖으로 움직여도 보이는 달이 바뀌지 않고, 포커스 링도 칸이 아니라 그리드 컨테이너(`outline-none`)라 선택 위치를 `bg-primary/5` 배경으로만 알 수 있다 | `calendar-grid.tsx:93-105,252`, `calendar-cell.tsx:46` |
| O-10 | 드래그 시작에서 `activatorEvent` 를 `PointerEvent` 로 가정해 `clientX` 를 읽는다. 터치 센서가 활성화한 경우 이벤트가 `TouchEvent` 라 `clientX` 가 없고 `grabOffset` 이 NaN 이 되어 날짜 계산이 깨질 수 있다(추정, 미확인). 막대에 `touch-action` 지정도 없다 | `calendar-grid.tsx:166-173`, `calendar-event.tsx:68-74` |
| O-11 | 폼 검증 오류 문구가 zod 기본 영어 메시지("Start date must be before or equal to end date", 빈 제목은 zod 기본 문구)로 한국어 화면에 그대로 노출. 편집 팝오버의 종료일 오류는 문구 없이 빨간 테두리만 | `entities/calendar/validate.ts:25-39`, `calendar-event-form.tsx:106,144,163`, `calendar-event-edit-popover.tsx:141` |
| O-12 | 일정 폼 대화상자에 최대 높이 · 스크롤이 없다(`fixed top-1/2 -translate-y-1/2 grid`). 낮은 화면(가로 모드 모바일)에서 폼이 viewport 보다 길면 위아래가 잘려 접근 불가(추정) | `shared/ui/dialog.tsx:54`, `calendar-event-form.tsx:91` |
| O-13 | 죽은 코드: ① `CalendarEventForm` 의 수정 모드(`editingEvent`), ② `CalendarCell` 의 `onShowMore` `overflowEvents` props(받고 안 씀), ③ `CalendarEmpty` · `CalendarError`, ④ `isSameDay` `generateId`(테스트에서만), ⑤ `shared/ui/context-menu.tsx`(어디서도 import 안 됨), ⑥ 토큰 재생성 훅 `useRegenerateToken` `useRegenerateIcsToken` 와 `createSubscriptionAction`(화면 연결 없음), ⑦ 다국어 `en` `ja`(화면에서 `ko` 만 사용) | `calendar-grid.tsx:45`, `calendar-cell.tsx:10-19`, `features/calendar/calendar-empty.tsx`, `calendar-error.tsx`, `shared/ui/context-menu.tsx`, `entities/calendar/query.ts:160-182`, `calendar-widget.tsx:93` |
| O-14 | 로그인 버튼에 진행 · 오류 상태가 없다. 로그인한 사용자가 `/login` 에 접근해도 `/calendar` 로 보내지 않는다 | `login-widget.tsx:12-13` |
| O-15 | AI 패널이 폭 분기 없이 `shrink-0` + 320px 이상이라 모바일(380px)에서 캘린더 본문을 거의 없앤다(추정). 패널은 오버레이가 아닌 가로 배치다 | `ai-chat-panel.tsx:75`, `shared/constant/ai.ts:15-17` |
| O-16 | 한글 IME 조합 중 Enter 처리가 없는 곳: AI 입력(Enter 전송), 그룹 이름 입력(Enter 저장), 편집 팝오버 제목(Enter 저장). 조합 확정 Enter 가 전송 · 저장을 일으켜 마지막 글자가 중복되거나 잘릴 수 있다(추정) | `ai-chat-input.tsx:25-30`, `calendar-sidebar.tsx:235`, `calendar-event-edit-popover.tsx:102` |
| O-17 | AI 패널을 닫아도 진행 중 스트림을 중단하는 정리 코드가 없고(`useAiChatStream` 에 언마운트 정리 없음), 닫으면 대화 · 프로바이더 · 모델 · 너비가 모두 사라진다(F-088) | `entities/ai/query.ts:47-66`, `calendar-widget.tsx:130` |
| O-18 | 로딩 스켈레톤이 실제 화면(사이드바 · 헤더 · 요일 줄 · 칸 높이 120px)과 구조가 달라 전환 때 레이아웃이 크게 변한다. 스켈레톤의 헤더 줄은 `h-10`, 실제 헤더는 `py-2` + 버튼 높이 | `calendar-loading.tsx:5-16`, `calendar-header.tsx:24` |
| O-19 | 서버 컴포넌트가 던지는 예외(미인증 `Unauthorized`, API 장애)를 받는 `error.tsx` 가 없다. 화면용 오류 컴포넌트(`CalendarError`)는 있으나 쓰이지 않는다. 일정 · 그룹 조회 실패가 클라이언트에서는 토스트도 화면 문구도 없이 초기 데이터로 대체된다 | `app/` 구조, `features/calendar/calendar-error.tsx`, `calendar-widget.tsx:41-42` |
| O-20 | 그룹 줄 · 일정 막대의 우클릭 메뉴가 키보드 · 터치(iOS Safari 는 contextmenu 이벤트가 없음, 미확인)로는 열리지 않아 일정 수정 · 그룹 이동 · 그룹 수정 · 삭제 경로가 마우스(우클릭)에 한정된다. 일정 삭제만 Delete 키로 대체 가능 | `calendar-grid.tsx:126-131`, `calendar-sidebar.tsx:182-185,206` |
| O-21 | 영어 하드코딩 접근성 이름이 한국어 화면에 섞여 있다(헤더 · 리사이즈 핸들 · 색 이름, C-19). 아이콘만 있는 버튼 중 `aria-label` 이 없는 것: 미니 달력 이전 / 다음, 그룹 `+` 버튼, 편집 팝오버의 그룹 원 버튼 | `calendar-sidebar.tsx:35-40,194-196`, `calendar-event-edit-popover.tsx:149-154` |
| O-22 | 소개 페이지가 "한국어, 영어, 일본어를 지원합니다. 인터페이스 전체가 선택한 언어로 표시됩니다." 라고 말하지만 언어 선택 UI 가 없고 `ko` 로 고정(`locale={ko}`) | `shared/constant/marketing.ts:15-16`, `calendar-widget.tsx:93` |
| O-23 | 푸터 연도 "2026" 하드코딩. 홈 · 소개 내비의 "시작하기" 가 홈은 세션 기반, 소개는 항상 `/login` 으로 서로 다르다 | `home-widget.tsx:89,31`, `about-widget.tsx:79,27` |
| O-24 | CalDAV 대화상자가 토큰 원문을 입력창에 그대로 보여 주고 복사 버튼은 없으며, `.ics` 링크의 `download` 속성은 출처가 다르면 무시될 수 있다(미확인). 서버 주소 치환용 호스트(`caldav.hyns.dev`)가 상수에 고정 | `caldav-profile-dialog.tsx:122,168`, `shared/constant/caldav.ts:10`, `calendar-export.tsx:36` |
| O-25 | 그룹이 숨김일 때 그룹 칸에 색이 전혀 안 보여(F-042) 어떤 그룹이 어떤 색인지 다시 켜기 전에는 알 수 없다. 막대 · 칸의 흰 글자(`text-white`)는 `bg-amber-500` 같은 밝은 색 위에서 대비가 낮을 수 있다(미확인) | `calendar-sidebar.tsx:208-214`, `calendar-event.tsx:69` |
| O-26 | 미니 달력이 장식에 가깝다: 날짜를 눌러도 이동 · 선택이 안 되고, 선택 날짜 · 일정 유무 표시도 없다(F-038) | `calendar-sidebar.tsx:50-68` |
| O-27 | 알려진 미수정 버그(기존 문서): BUG-5 더보기 서랍이 숨긴 그룹 일정까지 보임(F-074), BUG-6 부분 PATCH 의 `isAllDay` 기본값(C-13), BUG-7 월 이동 로딩(O-04). 화면 재디자인에서 고치지 않는다(A-1) | `docs/bug-hunt-2026-07-10.md:15-17` |

---

## 19. 항목 수

영역별 표 항목: 전역 10, 홈 5, 소개 5, 로그인 4, 캘린더 셸 13, 미니 달력 2, 그룹 9, 월 그리드 14, 일정 막대 10, 더보기와 서랍 2, 일정 폼 3, 팝오버 · 상세 · 삭제 5, 내보내기 4, AI 13, 상태 5. 합계 104개(F-001 ~ F-104). 구현 의존 19개(C-01 ~ C-19), 테스트 6개 묶음(T-01 ~ T-06), 결함 · 어색한 점 27개(O-01 ~ O-27).

미확인 모음(실행 · 장치 검증이 필요): 터치 장치의 드래그 활성 센서와 `grabOffset`(O-10), iOS 의 contextmenu(O-20), 다크 모드 토스트 색(O-02), 한글 IME 중 Enter(O-16), 일정 폼의 낮은 화면 스크롤(O-12), 편집 팝오버 높이(C-08), 서버에 저장된 실제 색 문자열 분포(C-04), Sharpening 의 기본 border 색 규칙(C-14), `@sharpening/shadcn` 의 bun 테스트 환경 import(T-01).
