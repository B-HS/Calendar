# bcalendar — Sharpening 화면 배치 설계 (layout-spec)

작성일 2026-12-15. 구현 전 설계 문서다. 근거는 실제로 읽은 파일이고, 확인하지 못한 것은 "미확인"으로 적는다. 앱을 실행하거나 빌드하지 않았다.

약칭

- `RULES` = `/Users/hyunseokbyun/development/sharpning/docs/ai/RULES.md`, `DM` = 같은 폴더 `DECISION-MATRIX.md`, `PIT` = 같은 폴더 `PITFALLS.md`, `HC` = 같은 폴더 `HARNESS-CONTRACT.md`
- `LS` = `/Users/hyunseokbyun/development/sharpning/docs/patterns/layouts-and-states.md`, `DT` = `/Users/hyunseokbyun/development/sharpning/docs/foundations/design-tokens.md`
- `PKG/` = `/Users/hyunseokbyun/development/Calendar/node_modules/@sharpening/shadcn/components/`(원본과 같음, `component-mapping.md` 머리말)
- `MAIL/` = `/Users/hyunseokbyun/development/mail/`, `MAIL-LS` = `MAIL/docs/memory/sharpening-redesign/layout-spec.md`
- `FI` = 같은 폴더 `feature-inventory.md`(F-*, C-*, O-*, T-*), `CM` = 같은 폴더 `component-mapping.md`(Q-*, R-*)
- 경로 접두가 없는 파일은 `/Users/hyunseokbyun/development/Calendar/` 기준이다. `features/calendar/` 는 `fc/`, `features/ai-chat/` 는 `fa/` 로 줄인다.

결정 근거: `docs/acknowledge/2026-12-14-sharpening-redesign.md` A-1 ~ A-9. 이 문서는 CM 7절의 권고 Q-1, Q-3 ~ Q-14 를 채택한 것으로 가정하고 쓴다(Q-2 는 3-5절에서 다르게 권고). 채택이 바뀌면 해당 절만 고친다.

---

## 0. 원칙과 화면 모델

### 0-1. 원칙

1. 기능 보존(A-1). FI 의 F-001 ~ F-104 는 9절 표에서 모두 새 자리를 갖는다. 새 동작을 더하지 않고, 누를 수 없는 것을 컨트롤처럼 그리지 않는다. 결함(O-*) 가운데 로직을 고치는 것은 두 건뿐이다: 그리드 키 가드(O-07, 12절 Q-10)와 한글 조합 중 Enter 가드(O-16, Q-5). 모양을 바꾸면서 함께 풀리는 것(O-02, O-12, O-15, O-18, O-21, O-25)은 9절 표에 적는다.
2. 블루프린트에 억지로 맞추지 않는다(A-2). 월 그리드는 이 앱의 본체이고, 쇼케이스에 대응 화면이 없다. 셸 문법(단일 주 헤더 · 사이드바 · `h-sub-bar` 수평선 · 1px 경계 소유 · 3단 깊이)만 `MAIL/` 과 paas-console 에서 빌리고 KPI 격자 · 인스펙터 레일 같은 칸은 만들지 않는다(MAIL-LS 0-2 와 같은 태도).
3. 그리드의 절대 배치 수식은 건드리지 않는다. 3-1절의 불변 목록을 지키는 범위에서만 모양을 바꾼다. 이 문서의 어떤 결정도 `shared/constant/calendar.ts:3-6` 의 상수와 `calendar-grid.tsx:81` 의 `28` 을 바꾸지 않는다.
4. 색은 토큰만 쓴다(RULES 3절 29-33행). 예외는 서버 데이터인 그룹 색 9종과 폴백 `bg-slate-400`(A-7), Google 로고 상표색 4개(`widgets/login/login-widget.tsx:50-62`, CM 2-5)뿐이다.

### 0-2. 화면 모델

| 화면 | 모델 | 근거 |
| --- | --- | --- |
| `/calendar` | 모든 폭에서 뷰포트 고정 셸 `h-dvh overflow-hidden`. 스크롤은 그리드 컨테이너 · 그룹 목록 · AI 메시지 목록 안에서만 일어난다 | 그리드가 스크롤 컨테이너이고 `DragOverlay` 가 그 안에서 `fixed` 로 따라다닌다(C-15, C-18). RULES 5절 68행의 모바일 문서 스크롤과 다르다(10-1 K-1) |
| `/`, `/about` | 문서 스크롤. 주 헤더 하나만 `sticky top-0 z-30` | RULES 5절 63-68행. 지금의 `fixed` + `backdrop-blur`(`widgets/home/home-widget.tsx:21`)를 바꾼다 |
| `/login` | 문서 스크롤, 가운데 카드 하나 | `MAIL/app/[locale]/login/page.tsx` 와 같은 모양(MAIL-LS 10절) |

- Server / Client 경계는 지금 구조를 유지한다. 서버는 `app/(app)/calendar/page.tsx:8-23` 의 데이터 조회와 `Suspense` 뿐이고, 위젯은 모두 `'use client'` 다. RULES 7절 123행(widgets 는 Server Component)과 다르지만 mail 도 바꾸지 않았다(MAIL-LS 13-2 C-4). `*.client.tsx` 이름 관례도 도입하지 않는다.
- `h-screen`(`widgets/calendar/calendar-widget.tsx:104`)은 `h-dvh` 로 바꾼다(모바일 주소창 높이, MAIL-LS 10절).

### 0-3. 폭 구간

| 구간 | 폭 | 기준 | 셸 |
| --- | --- | --- | --- |
| 모바일 | `< 768px` | 지금 `md` 분기(`calendar-widget.tsx:105,117`, `fc/calendar-header.tsx:27`) 유지 | 헤더 40px, 사이드바는 왼쪽 Sheet, AI 는 오른쪽 Sheet |
| 태블릿 | `768 ~ 1023px` | `md` | 헤더 44px, 사이드바 인라인 256px, AI 는 오른쪽 Sheet |
| 데스크톱 | `>= 1024px` | `lg`, 새 분기(12절 Q-2) | AI 인라인 패널 320 ~ 640px |

- 일정 시간 표시의 `min-[900px]` 뷰포트 분기(`fc/calendar-event.tsx:94`)는 그대로 둔다(10-1 K-2).

### 0-4. 깊이 · 선 · 높이 한눈에

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 깊이 1 `bg-sidebar` | 주 헤더, 사이드바, 모바일 사이드바 Sheet | RULES 3절 31행, MAIL-LS 1-1 |
| 깊이 2 `bg-background` | 다른 달 칸, AI 패널(머리 · 모델 바 · 메시지 영역) | DT 1절 |
| 깊이 3 `bg-card` | 요일 줄, 이번 달 칸, 일정 막대 바탕, AI 입력부 | DT 1절. 요일 줄을 카드 면에 두는 이유는 3-2(일요일 글자 대비) |
| 떠 있는 표면 `bg-popover` | 메뉴 · 팝오버 · 대화상자 · Sheet · Drawer · 드래그 복제본 | 패키지 기본 |
| 높이 | 주 헤더 `h-header-mobile md:h-header`(40/44, 아래 선 포함), 머리 바 `h-sub-bar` 40(아래 선 포함), 모델 바 `h-9`, 메뉴 · 목록 행 `h-7`, 표준 컨트롤 `h-8` | RULES 5절, `MAIL` 커밋 482918e "주 헤더 높이를 테두리 포함 40/44px" |
| 수평선 | `md` 이상에서 사이드바 미니 달력 머리, 요일 줄, AI 머리의 아래 선이 모두 `y = 44 + 40 = 84px` | RULES 5절 71-74행 |
| 수직선 | `md` 이상에서 헤더 브랜드 칸과 사이드바가 같은 `w-rail`(256px)이라 `x = 256` 선이 헤더부터 바닥까지 한 줄 | RULES 5절 73행, MAIL-LS 1-1 |
| 선 | 모두 1px `border-border`(사이드바 안 `border-sidebar-border`). 한 경계는 한 요소만 소유 | RULES 4절 41,51-54행 |

---

## 1. `/calendar` 셸

### 1-1. 구역 표

| 구역 | 요소 · 파일 | 크기 | 깊이 | 소유하는 선 |
| --- | --- | --- | --- | --- |
| 셸 루트 | `fc/calendar.tsx:62` 의 div(className 은 위젯이 넘김) | `h-dvh`, `flex-col` | 상속 | 없음 |
| 주 헤더 | `header`, `fc/calendar-header.tsx` | 전폭, 40 / 44px | `bg-sidebar` | `border-b` |
| 헤더 브랜드 칸 | 헤더 안 `span` | `md` 이상 `w-rail` | `bg-sidebar` | `border-e` |
| 본문 행 | `div.flex.min-h-0.flex-1` | 남은 높이 | 없음 | 없음 |
| 사이드바 | `fc/calendar-sidebar.tsx` 루트 | `md` 이상 `w-rail` 256px | `bg-sidebar` | `border-e border-sidebar-border`(위젯이 className 으로 줌, 11-3 K-A1) |
| 미니 달력 묶음 | 사이드바 첫 구역 | 머리 `h-sub-bar` + 본문 | `bg-sidebar` | 머리 `border-b`, 묶음 `border-b` |
| 그룹 구역 | 머리 `h-8` + `ScrollArea flex-1` | 남은 높이 | `bg-sidebar` | 없음 |
| 내보내기 구역 | `fc/calendar-export.tsx` 루트 | 내용 높이 | `bg-sidebar` | `border-t` |
| 본문 | `main` | `flex-1 min-w-0` | `bg-card` | 없음 |
| 요일 줄 | 그리드 안 첫 줄, `sticky top-0` | `h-8 md:h-sub-bar` | `bg-card` | `border-b`, 칸마다 `border-e`(마지막 칸 제외) |
| 날짜 칸 | `fc/calendar-cell.tsx` | 주 줄 `flex-1` + 지금의 `minHeight`, 칸 `min-h-[120px]` | 이번 달 `bg-card`, 다른 달 `bg-background` | `border-e`(마지막 열 제외), `border-b`(마지막 주 제외) |
| AI 패널(`lg` 이상) | `aside`, `fa/ai-chat-panel.tsx` | 320 ~ 640px, 기본 400 | `bg-background` | 그리드와의 경계는 시작 쪽 1px 손잡이가 소유 |
| AI 머리 | 패널 첫 줄 | `h-sub-bar` | `bg-background` | `border-b` |
| AI 모델 바 | 둘째 줄(조건부) | `h-9` | `bg-background` | `border-b` |
| AI 입력부 | `form` | 내용 높이 | `bg-card` | `border-t` |

- 그리드의 오른쪽 끝(마지막 열)과 아래 끝(마지막 주)은 선을 두지 않는다. 오른쪽은 뷰포트 끝이거나 AI 손잡이 선, 아래는 뷰포트 끝이다(LS 4절 판별표 "바 줄 끝").
- 그리드의 시작 쪽 경계는 `md` 이상에서 사이드바 `border-e` 가 소유한다. 그리드는 `border-s` 를 갖지 않는다.

### 1-2. 위젯 골격 (`widgets/calendar/calendar-widget.tsx`)

```tsx
<Calendar {...calendarProps} className='h-dvh flex-col tabular-nums'>
    <CalendarHeader
        onToggleSidebar={() => setIsSidebarOpen(true)}
        actions={hasAi ? <AiChatToggle isOpen={isAiOpen} onToggle={() => setIsAiOpen((prev) => !prev)} /> : null}
    />
    <div className='flex min-h-0 flex-1'>
        <CalendarSidebar className='hidden w-rail border-e border-sidebar-border md:flex'>
            {subscription && <CalendarExport icsUrl={...} caldavUrl={...} caldavToken={...} subscriptionName={...} />}
        </CalendarSidebar>
        <main className='flex min-w-0 flex-1 flex-col bg-card'>
            <CalendarGrid />
        </main>
        {hasAi && isAiOpen && isAiInline && <AiChatWidget today={today} layout='inline' onClose={() => setIsAiOpen(false)} />}
    </div>
    <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
        <SheetContent
            side='left'
            hasCloseButton={false}
            aria-describedby={undefined}
            className='w-72 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground md:hidden'>
            <SheetHeader className='h-sub-bar shrink-0 flex-row items-center justify-between gap-2 border-b border-sidebar-border py-0 ps-3 pe-0'>
                <SheetTitle className='min-w-0 truncate leading-normal'>{APP_NAME}</SheetTitle>
                <SheetClose asChild>
                    <Button variant='ghost' size='bar-icon' aria-label={ko.close} className='border-s border-sidebar-border'>
                        <HugeiconsIcon icon={Cancel01Icon} />
                    </Button>
                </SheetClose>
            </SheetHeader>
            <CalendarSidebar className='min-h-0 w-full flex-1' />
        </SheetContent>
    </Sheet>
    {hasAi && !isAiInline && <AiChatSheet open={isAiOpen} onOpenChange={setIsAiOpen} today={today} />}
</Calendar>
```

- `isAiInline = useMediaQuery(AI_PANEL_INLINE_MEDIA_QUERY)`(새 훅 `shared/hooks/use-media-query.ts`, `useSyncExternalStore` + `matchMedia`, 서버 스냅샷 `false`). AI 는 처음에 닫혀 있으므로(`calendar-widget.tsx:38`) 서버 · 클라이언트 첫 렌더가 같다.
- `className` 에 넘기는 `tabular-nums` 는 지운 전역 규칙(`app/globals.css:119-124`, C-14)을 대신한다. 포털로 그려지는 표면(팝오버, 서랍, 대화상자)은 각 묶음이 따로 준다(CM 4-1).
- `fc/calendar.tsx` 는 고치지 않는다. 루트 `cn('flex h-full w-full overflow-hidden', className)` 에 `h-dvh flex-col` 이 합쳐진다(`h-full` 은 `tailwind-merge` 가 `h-dvh` 로 덮는다, 둘 다 기본 Tailwind 클래스라 병합 대상).
- 높이 체인(C-15): 루트 `h-dvh overflow-hidden` → 본문 행 `min-h-0 flex-1` → `main` `flex-col` → 그리드 `min-h-0 flex-1 overflow-auto`. AI `aside` 는 행의 기본 `stretch` 로 높이를 받고 `min-h-0` 을 둔다.
- 사이드바 Sheet 의 구조는 패키지 `Sidebar` 모바일 시트(`PKG/sidebar.tsx:84-95`)와 `MAIL/features/sidebar/mobile-sidebar-sheet.tsx` 를 따른다. `SheetDescription` 대신 `aria-describedby={undefined}`(`MAIL/widgets/ai-chat/ai-chat-sheet.tsx` 와 같은 처리, CM 3절 16번).
- 모바일 Sheet 에는 내보내기를 넣지 않는다(지금도 없음, F-032 · O-06, 12절 Q-4).

### 1-3. 주 헤더 (`fc/calendar-header.tsx`)

```tsx
<header data-sticky-chrome='header' className='sticky top-0 z-30 flex h-header-mobile shrink-0 border-b border-border bg-sidebar md:h-header'>
    <div role='toolbar' aria-label={locale.calendarNavigation} className='flex min-w-0 flex-1 items-stretch'>
        {onToggleSidebar && (
            <Button variant='ghost' size='bar-icon' aria-label={locale.openSidebar} className='border-e border-border md:hidden' onClick={onToggleSidebar}>
                <HugeiconsIcon icon={Menu01Icon} />
            </Button>
        )}
        <span className='hidden w-rail shrink-0 items-center border-e border-border ps-3 text-sm font-semibold tracking-tight md:flex'>{APP_NAME}</span>
        <h1 aria-live='polite' className='flex min-w-0 flex-1 items-center ps-3 text-sm font-semibold tabular-nums'>
            <span className='truncate leading-normal'>{title}</span>
        </h1>
        <div className='flex shrink-0 items-stretch'>
            {actions}
            <Button variant='ghost' size='bar-sm' className='border-s border-border' onClick={goToToday} aria-label={locale.today}>{locale.today}</Button>
            <Button variant='ghost' size='bar-icon' className='border-s border-border' onClick={goToPrevMonth} aria-label={locale.prevMonth}>
                <HugeiconsIcon icon={ArrowLeft01Icon} />
            </Button>
            <Button variant='ghost' size='bar-icon' className='border-s border-border' onClick={goToNextMonth} aria-label={locale.nextMonth}>
                <HugeiconsIcon icon={ArrowRight01Icon} />
            </Button>
        </div>
    </div>
</header>
```

| 셀 | 컴포넌트 | 표시 폭 | 동작 · 근거 |
| --- | --- | --- | --- |
| 사이드바 열기 | `Button ghost bar-icon`, `border-e`, `Menu01Icon`(hugeicons, 설치본에 있음 확인) | `< md` | F-030. 인라인 svg(`calendar-header.tsx:28-30`)를 바꾼다(A-6) |
| 브랜드 | 정적 `span`, `w-rail border-e` | `>= md` | 링크가 아니다(새 이동을 만들지 않음, A-1). 수직선 정렬용(12절 Q-8) |
| 월 제목 | `h1`, `text-sm font-semibold tabular-nums`, `aria-live='polite'` | 전 폭 | F-027. 지금 `text-xl`(33행)을 바 밀도에 맞춰 줄인다(RULES 2절 16행, 12절 Q-9) |
| AI 토글 | `actions` 로 받는 `AiChatToggle` = 패키지 `Toggle size='bar'` `className='w-10 border-s border-border px-0'` `pressed={isOpen}` `onPressedChange={() => onToggle()}` `aria-label={AI_LABEL.title}` | AI 활성일 때만 | F-033. Radix Toggle 이 `aria-pressed` 를 넣는다. 켜짐은 `bg-foreground text-background`(`PKG/toggle.tsx:11`). mail 헤더 AI 셀과 같다(MAIL-LS 2-2 셀 8). Tooltip · PopoverTrigger 로 감싸지 않는다(감싸면 `data-state` 가 덮여 눌림 모양이 사라짐, `MAIL/docs/quality-assurance/2026-12-13-sharpening-redesign.md` 133행) |
| 오늘 | `Button ghost bar-sm`, `border-s` | 전 폭 | F-029 |
| 이전 · 다음 | `Button ghost bar-icon`, `border-s` | 전 폭 | F-028. 접근성 이름을 한국어로(12절 Q-12) |

- 셀 순서는 지금(`calendar-header.tsx:37-48`: 액션 → 오늘 → 이전 → 다음)과 같다. 줄 끝 클러스터라 셀마다 시작 쪽 `border-s` 하나만, 마지막 셀의 `border-e` 는 없다(LS 4절 판별표).
- 높이 토큰과 `border-b` 를 같은 요소에 둬 테두리 포함 40/44px 이 되게 한다(mail 화면 확인에서 1px 초과를 고친 경위, 커밋 482918e).
- 380px 폭 계산: 메뉴 40 + AI 40 + 오늘 약 42(`bar-sm` `px-2.5` + 11px 두 글자) + 이전 40 + 다음 40 = 202px, 제목 칸 178px("12월 2026" 은 약 60px). 바는 한 줄을 유지한다(RULES 6절 102행).
- 아이콘은 `size` prop 을 주지 않고 `bar-*` 의 14px 기본(`PKG/button.tsx:9`)에 맡긴다.
- `sticky top-0 z-30` 과 `data-sticky-chrome='header'` 는 고정 셸이라 스크롤 효과는 없지만 RULES 5절 70행의 포커스 규칙을 받기 위해 둔다(MAIL-LS 2-1 과 같음).

### 1-4. 사이드바 셸

- 데스크톱(`>= md`): 인라인, `w-rail`(256px, 지금 `w-56` 224px, `calendar-sidebar.tsx:188`), `bg-sidebar text-sidebar-foreground`, 접기 기능 없음(패키지 `Sidebar` 의 `onToggle` 을 쓰지 않음, CM 3절 5번). 패키지 `Sidebar` 컴포넌트 자체는 쓰지 않는다(본문이 `nav aria-label='주 메뉴'` 로 고정되어 내용과 맞지 않음, `PKG/sidebar.tsx:76`).
- 모바일(`< md`): 왼쪽 `Sheet`, `w-72`(288px, `--sp-dim-sidebar-width-mobile`). 닫기: 머리 닫기 셀, 바깥 클릭, Esc. 지금의 아래로 끌어 닫기(vaul)는 없어진다(9절 F-032).
- 사이드바 루트 클래스: `flex min-h-0 shrink-0 flex-col bg-sidebar text-sidebar-foreground` + 사용처 `className`. 폭과 `border-e` 는 사용처가 준다(11-3 K-A1). 루트가 `w-rail` 을 갖고 사용처가 `w-full` 로 덮는 방식은 `tailwind-merge` 가 `w-rail` 을 폭 그룹으로 인식하는지 미확인이라 피한다(CM 7-3 마지막 항목).

### 1-5. AI 패널 자리와 너비

| 폭 | 형태 | 너비 | 닫기 |
| --- | --- | --- | --- |
| `>= lg` | 본문 행의 마지막 `aside`(오버레이 아님) | 지금 그대로 `style={{ width }}`, 320 ~ 640, 기본 400(`shared/constant/ai.ts:15-17`) | 머리 닫기 셀, 헤더 토글 |
| `< lg` | 오른쪽 `Sheet`(`widgets/ai-chat/ai-chat-sheet.tsx`, 새 파일) | `w-full`, `sm` 이상 `max-w-md`(448px) | 머리 닫기 셀, 헤더 토글(오버레이에 가려짐), 바깥 클릭, Esc |

- 너비 손잡이(`>= lg` 에만): `role='separator' aria-label={AI_LABEL.resize} aria-orientation='vertical'`, 클래스 `absolute inset-y-0 inset-s-0 z-10 w-px cursor-col-resize touch-none bg-border transition-colors outline-none after:absolute after:inset-y-0 after:-inset-x-1.5 hover:bg-ring`(MAIL-LS 13-1 N-1, CM 2-3). 지금의 `w-1 -translate-x-1/2 hover:bg-primary/40`(`fa/ai-chat-panel.tsx:82`)과 `aside` 의 `border-l`(75행)을 지운다. 이 선이 그리드와 AI 사이 경계를 소유한다.
- 수식 `window.innerWidth - clientX`(61행, C-09)는 그대로다. 인라인 패널이 여전히 뷰포트 오른쪽 끝에 붙어 있어 전제가 유지된다.
- Sheet 에서는 손잡이와 인라인 폭을 그리지 않는다(`layout='sheet'`, 11-3 K-D1).
- 닫으면 언마운트되어 대화가 사라지는 동작(F-088)은 두 형태 모두 같다(Radix Dialog 도 닫히면 내용을 언마운트).

### 1-6. 폭별 표 (380 ~ 3840px)

| 폭 | 주 헤더 | 사이드바 | 그리드(열 폭) | AI |
| --- | --- | --- | --- | --- |
| 380 (`xs`) | 40px, [메뉴][제목][AI][오늘][‹][›] | 왼쪽 Sheet 288px | 전폭, 열 약 54px. 요일 줄 32px. 6주 x 120px 이상이라 그리드가 세로 스크롤, 요일 줄 고정 | 오른쪽 Sheet 전폭 |
| 640 (`sm`) | 같음 | 같음 | 열 약 91px | Sheet `max-w-md` |
| 768 (`md`) | 44px, 메뉴 셀 숨김, 브랜드 256px 칸 | 인라인 256px | 열 약 73px. 요일 줄 40px(y=84 정렬) | Sheet `max-w-md` |
| 1024 (`lg`) | 같음 | 같음 | AI 닫힘 약 110px, AI 기본 400 열림 약 52px, 최소 320 약 64px | 인라인 |
| 1280 (`xl`) | 같음 | 같음 | AI 닫힘 약 146px, 열림(400) 약 89px | 인라인 |
| 1536 ~ 1919 (`2xl`) | 같음 | 같음 | 열 약 183 ~ 238px | 인라인 |
| 1920 ~ 2559 (`3xl`) | 같음 | 같음 | 열 약 238 ~ 329px | 인라인 |
| 2560 ~ 3839 (`4xl`) | 같음 | 같음 | 열 약 329 ~ 512px. 주 줄은 `flex-1` 로 높이를 채움 | 인라인 |
| 3840 (`5xl`) | 같음 | 같음 | 열 약 512px | 인라인 |

- 빈 사분면이 생기지 않는다(RULES 6절 94행). 그리드가 본문 전체를 채우고, 남는 높이는 주 줄 `flex-1` 이 나눠 갖는다(RULES 6절 95행 "구역 격자는 flex-1"). 레인 수는 `MAX_VISIBLE_LANES` 4 로 고정이라 큰 화면에서 칸 아래가 비는 것은 받아들인다(C-01, 바꾸면 테스트 T-02 실패).
- 1024 에서 AI 를 열면 열이 모바일 수준(52px)까지 좁아진다. 사용자가 손잡이로 320 까지 줄일 수 있다. 문턱을 `xl` 로 올릴지는 12절 Q-2.

---

## 2. 사이드바 내용 (`fc/calendar-sidebar.tsx` 와 분리할 새 파일)

구역 순서: 미니 달력 묶음 → 그룹 구역(`flex-1`) → `children`(내보내기). 지금의 `Separator`(190행)는 미니 달력 묶음의 `border-b` 가 대신한다.

### 2-1. 미니 달력 (`fc/calendar-mini-month.tsx`, 지금 24-71행을 옮김)

```tsx
<div className='shrink-0 border-b border-sidebar-border'>
    <div className='flex h-sub-bar items-stretch border-b border-sidebar-border'>
        <span className='flex min-w-0 flex-1 items-center ps-3 text-xs font-semibold tabular-nums'>
            <span className='truncate leading-normal'>{title}</span>
        </span>
        <Button variant='ghost' size='bar-icon' aria-label={locale.prevMonth} className='border-s border-sidebar-border' onClick={goToPrevMonth}>
            <HugeiconsIcon icon={ArrowLeft01Icon} />
        </Button>
        <Button variant='ghost' size='bar-icon' aria-label={locale.nextMonth} className='border-s border-sidebar-border' onClick={goToNextMonth}>
            <HugeiconsIcon icon={ArrowRight01Icon} />
        </Button>
    </div>
    <div className='px-3 py-2'>
        <div className='grid grid-cols-7'>{/* 요일: flex h-6 items-center justify-center text-3xs font-medium text-muted-foreground */}</div>
        {/* 6주: grid grid-cols-7, 칸 flex h-7 items-center justify-center text-2xs tabular-nums */}
        {/* 숫자 span: flex size-5 items-center justify-center, 오늘이면 rounded-[var(--sp-radius-control)] bg-primary font-semibold text-primary-foreground, 다른 달이면 text-muted-foreground */}
    </div>
</div>
```

- 머리를 `h-sub-bar` 바로 만들어 요일 줄 · AI 머리와 `y = 84` 에서 맞춘다(RULES 5절 74행). CM 2절 7번의 `outline icon-xs` 이동 버튼 대신 바 셀을 쓴다(10-2 차이 D-3).
- 날짜는 지금처럼 `div` 이고 누를 수 없다(F-038, O-26). 호버 배경을 주지 않는다(컨트롤처럼 보이지 않게).
- 요일 `text-3xs` 는 RULES 2절 16행이 허용한 "달력 요일 머리". 오늘 표시는 `rounded-full`(59행) 대신 컨트롤 반경(RULES 1절 8,10행).
- 다른 달 숫자의 `/40` 알파(60행)는 뺀다. `text-muted-foreground` 만으로 구분되고 라이트에서 대비가 낮아지지 않는다.
- 높이 합: 머리 40 + 요일 24 + 6주 x 28 + 위아래 16 = 248px.

### 2-2. 그룹 목록 (`fc/calendar-group-row.tsx` 새 파일 + 사이드바 본문)

```tsx
<div className='flex min-h-0 flex-1 flex-col'>
    <div className='flex h-8 shrink-0 items-center justify-between ps-3 pe-1'>
        <h2 className='text-2xs font-medium uppercase tracking-[0.025em] text-muted-foreground'>{locale.group}</h2>
        <Button variant='ghost' size='icon-xs' aria-label={locale.newGroup} onClick={handleOpenCreate}>
            <HugeiconsIcon icon={Add01Icon} />
        </Button>
    </div>
    <ScrollArea className='min-h-0 flex-1'>
        <div className='flex flex-col pb-2'>{groups.map((group) => <CalendarGroupRow key={group.id} ... />)}</div>
    </ScrollArea>
</div>
```

그룹 행(`CalendarGroupRow`):

```tsx
<ContextMenu>
    <ContextMenuTrigger asChild>
        <button
            type='button'
            role='checkbox'
            aria-checked={group.visible}
            aria-label={group.name}
            onClick={() => onToggle(group.id)}
            className='flex h-7 w-full items-center gap-2 px-3 text-start text-xs hover:bg-sidebar-accent/70 focus-visible:-outline-offset-1'>
            <span className={cn('flex size-3.5 shrink-0 items-center justify-center rounded-[var(--sp-radius-control)] border',
                group.visible ? 'border-primary bg-primary text-primary-foreground' : 'border-input')}>
                {group.visible && <HugeiconsIcon icon={Tick02Icon} className='size-3' strokeWidth={2.5} />}
            </span>
            <GroupSwatch colorClass={group.color} />
            <span className={cn('min-w-0 truncate leading-normal', !group.visible && 'text-muted-foreground')}>{group.name}</span>
        </button>
    </ContextMenuTrigger>
    <ContextMenuContent>
        <ContextMenuItem onSelect={() => onEdit(group)}>{locale.editGroup}</ContextMenuItem>
        <ContextMenuItem onSelect={() => onDelete(group)} className='text-destructive focus:bg-destructive/10 focus:text-destructive'>{locale.deleteGroup}</ContextMenuItem>
    </ContextMenuContent>
</ContextMenu>
```

- 그룹 표시 토글은 행 전체가 `role='checkbox'` 버튼인 지금 구조(202-207행)를 유지한다. 바뀌는 점은 표시 모양이다: 켜짐 · 꺼짐을 중립 체크 상자(패키지 `Checkbox` 와 같은 모양, 색 무관)로 보이고, 그룹 색은 `GroupSwatch`(10px 사각) 로 항상 보인다. 이유: 흰 체크를 밝은 그룹 색 위에 두면 비텍스트 대비 3:1 에 못 미치고(3-5 표의 흰색 열, amber 2.15), 숨긴 그룹은 지금 색이 전혀 안 보인다(F-042, O-25). CM 2절 6번과 다른 결정이다(10-2 D-2).
- 행 높이 `h-7`(RULES 5절 89행 목록 행). 테두리 없는 요소라 전역 1px 아웃라인을 쓰고, `ScrollArea` 안에서 잘리지 않게 `-outline-offset-1`(RULES 4절 46행).
- 우클릭 메뉴는 패키지 `ContextMenu`(CM 2-1). `GroupContextMenu`(84-140행), `contextMenu` 상태(148행), `handleContextMenu`(182-185행)와 그 `preventDefault` 를 지운다(남기면 Radix 가 열지 않음, CM 2-1 주의 1). 그룹 메뉴는 `onCloseAutoFocus` 를 막지 않는다(포커스가 행으로 돌아간 뒤 대화상자가 열리고, 닫히면 다시 행으로).
- 그룹이 0개면 지금처럼 아무것도 그리지 않는다(F-040, 10-1 K-5).
- 그룹 대화상자(223-249행): `Dialog` + `DialogContent className='max-w-sm'` + `DialogHeader`(제목) + 본문 `div.grid.gap-4.p-4`(이름 `Input` 에 `aria-label={locale.groupName}` 추가, autoFocus · Enter 저장 유지) + `ColorPicker` + `DialogFooter`(취소 `ghost sm`, 저장 `default sm`). 패키지 `DialogContent` 는 패딩이 0 이라 본문 래퍼가 필수다(CM 1-3, R-4).
- 그룹 삭제 확인(251-266행): `AlertDialog`, `AlertDialogContent className='max-w-sm'`, 취소 `AlertDialogCancel`(ghost), 삭제 `AlertDialogAction onClick={handleConfirmDelete}`(destructive)(DM 4절 45행).
- `formColor` 초기화의 `group.color as EventColor`(160행)는 `isEventColor` 가드로 바꾸고, 가드에 걸리지 않는 값이면 기본색(`EVENT_COLORS[5]`)을 쓴다(`as` 금지 규칙, 동작은 9색 값이면 같음).

### 2-3. 내보내기 (`fc/calendar-export.tsx`, `fc/caldav-profile-dialog.tsx`)

```tsx
<div className={cn('shrink-0 border-t border-sidebar-border', className)}>
    <div className='flex h-8 items-center ps-3'>
        <h2 className='text-2xs font-medium uppercase tracking-[0.025em] text-muted-foreground'>{locale.export}</h2>
    </div>
    <div className='flex flex-col gap-2 px-3 pb-3'>
        {caldavUrl && <Button variant='outline' size='sm' className='w-full' onClick={...}>{locale.saveCaldavProfile}</Button>}
        {icsUrl && <Button variant='outline' size='sm' className='w-full' asChild><a href={icsUrl} download='calendar.ics'>{locale.downloadIcsFile}</a></Button>}
    </div>
    {/* CaldavProfileDialog 그대로 */}
</div>
```

- `Separator`(24행)를 지우고 구역 `border-t` 가 경계를 소유한다(RULES 4절 단일 소유). `text-xs`(29,35행)는 지운다(`sm` 이 11px, CM 1-1).
- 소제목 `h3`(26행)은 그룹과 같은 수준인 `h2` 로(시맨틱 계층, RULES 7절 122행).
- 구독 정보가 없거나 실패하면 지금처럼 구역 자체가 없다(F-083).
- CalDAV 대화상자: `DialogContent`(기본 `max-w-md`) + 본문 `div.grid.gap-4.p-4` + `Field` 4개. 서버 주소 · 토큰의 `Label` 에 `htmlFor` 와 입력 `id` 를 짝지운다(지금 163,167행은 짝이 없음). 토큰 입력의 `font-mono` 는 식별자라 유지(RULES 2절 20행). 저장 비활성 조건 · 입력값 유지(F-085)는 그대로.

---

## 3. 월 그리드 (`fc/calendar-grid.tsx`, `fc/calendar-cell.tsx`, `fc/calendar-event.tsx`)

### 3-1. 바꾸지 않는 것 (모양 변경 전 대조표)

| 항목 | 값 · 위치 | 관련 결합 |
| --- | --- | --- |
| 막대 층 | `pointer-events-none absolute inset-x-0 top-7 bottom-0 overflow-hidden`(`calendar-grid.tsx:284`) | C-02 |
| 칸 위쪽 구조 | 칸 `p-0.5`, 날짜 줄 `h-6`, 오늘 칩 `size-5`(`calendar-cell.tsx:43,52,55`) | C-02 |
| 주 줄 최소 높이 | `getMinHeight` 와 `28`(`calendar-grid.tsx:73-81`), 칸 `min-h-[120px]` | C-01, C-02 |
| 막대 · 더보기 · 미리보기 좌표 | 인라인 `top` · `left` · `width` · `height` 수식(`calendar-event.tsx:52-58`, `calendar-grid.tsx:310-316,334-339`) | C-01, C-03 |
| 열 구조 | 주 줄 `grid grid-cols-7`, 열 사이 `gap` 없음, 주 줄 좌우 패딩 없음, 추가 열 없음 | C-03 |
| 주 줄 표시 | `role='row' data-week-row`(271행) | C-05 |
| 막대 역할 | 막대 루트 `role='button' tabIndex={0}`, `{...attributes}{...listeners}` 를 루트 div 에 직접(61-78행). 막대를 다른 컴포넌트로 감싸거나 Slot 으로 props 를 덮지 않는다 | C-06, C-07 |
| dnd-kit | `DndContext id='calendar-dnd'`, `pointerWithin`, 센서 상수, 드래그 · 드롭 id 와 data(C-06 목록) | C-06 |
| 조상 | 그리드와 그 조상에 `transform` · `filter` · `backdrop-filter` · `contain` · `will-change` 를 두지 않는다(헤더 blur 금지) | C-15, C-18 |

- 격자선은 `gap-px bg-border` 로 그리지 않는다. 틈이 열 폭에서 빠져 `14.2857%` 열 수식이 어긋난다(C-03). 지금처럼 칸 테두리로 그린다.
- `border-r` 을 `border-e` 로 바꿔도 같은 1px 상자 안이라 좌표가 그대로다. 마지막 열에서 테두리를 빼도 칸 폭은 `1fr` 로 같고 막대는 주 줄 폭의 % 로 놓여 영향이 없다.

### 3-2. 그리드 컨테이너와 요일 줄 (`calendar-grid.tsx:249-267`)

- 컨테이너: `role='grid' aria-label={locale.calendarGrid} tabIndex={0}`, 클래스 `flex min-h-0 flex-1 flex-col overflow-auto focus-visible:-outline-offset-1`. 지금의 `outline-none`(252행)을 지워 키보드 포커스가 1px 안쪽 아웃라인으로 보이게 한다(RULES 4절 46행 "스크롤 영역", O-09 일부 해소).
- 요일 줄:

```tsx
<div role='row' className='sticky top-0 z-30 grid h-8 shrink-0 grid-cols-7 border-b border-border bg-card md:h-sub-bar'>
    {locale.weekdays.map((day, i) => (
        <div key={day} role='columnheader' className={cn('flex items-center justify-center border-e border-border text-2xs font-medium text-muted-foreground last:border-e-0',
            i === 0 && 'text-destructive', i === 6 && 'text-info')}>{day}</div>
    ))}
</div>
```

- `sticky top-0` 은 그리드가 세로로 스크롤될 때(높이 804px 미만, 380 ~ 1366x768 노트북 포함) 요일을 붙잡는다. 스크롤 컨테이너 안에 그대로 두는 이유: 밖으로 빼면 세로 스크롤바 폭만큼 주 줄과 열이 어긋난다. `sticky` 는 `fixed` 의 기준을 바꾸지 않는다(C-18 안전). `z-30` 은 막대(`z-10`) · 더보기 · 미리보기(`z-20`) 위.
- `role='row'` · `columnheader` 를 더한다(F-050 이 지적한 누락, 시맨틱만).
- 주말 색은 토큰 `text-destructive`(일) · `text-info`(토)(CM Q-3). 3-5 와 같은 방법으로 계산한 대비: 라이트 `bg-card` 위 destructive 4.76 · info 5.40, 다크 `bg-card` 위 6.26 · 7.44 로 모두 4.5:1 이상이다. 라이트 `bg-background` 위 destructive 는 4.18 이라 요일 줄을 `bg-background` 가 아니라 `bg-card` 에 둔다(깊이 문법보다 글자 대비를 우선). 다른 달 칸은 숫자가 `text-muted-foreground` 라 주말색이 쓰이지 않는다(`bg-background` 위 5.73 · 7.46).

### 3-3. 날짜 칸 (`calendar-cell.tsx`)

| 상태 | 클래스 | 지금 | 근거 |
| --- | --- | --- | --- |
| 기본 | `relative min-h-[120px] border-b border-e border-border bg-card p-0.5`, `dayIndex === 6` 이면 `border-e-0`, `weekIndex === WEEKS_IN_GRID - 1` 이면 `border-b-0` | `border-b border-r`(43행) | 1-1 선 소유 |
| 다른 달 | `bg-background`, 숫자 `text-muted-foreground`(주말색을 덮음) | `bg-muted/30`, 숫자 `/50`(44,52행) | 깊이 2단(RULES 3절 31행). 불투명 토큰이라 겹침 색이 섞이지 않음 |
| 선택 날짜 | `bg-selection` | `bg-primary/5`(46행) | `--sp-selection` 은 "선택 영역" 토큰(signal 20%, `PKG/../theme.css:37`). neutral 의 primary 는 흑백이라 5% 가 거의 보이지 않음(F-056) |
| 드롭 대상(드래그 중) | `bg-muted outline outline-1 -outline-offset-1 outline-signal` | `bg-primary/10`(45행) | 조작 대상 = signal 1px 선(3-6 선택 막대와 같은 문법). 선택 날짜와 모양이 달라 동시에 보여도 구분됨 |
| 주말 | 칸 글자색 `text-destructive` · `text-info` 상속 | `text-red-500` · `text-blue-500`(47-48행) | CM Q-3 |
| 오늘 | 숫자 `span` 에 `rounded-[var(--sp-radius-control)] bg-primary font-semibold text-primary-foreground` | `rounded-full`(55행) | RULES 1절 |
| 날짜 숫자 줄 | `flex h-6 items-center justify-end px-1 text-xs tabular-nums` | 같음 + `tabular-nums` | C-02 불변 |

- 상태 우선순위(같은 칸에 겹칠 때): 드롭 대상 > 선택 > 다른 달 > 기본. `cn` 의 나중 클래스가 이기도록 이 순서의 역순으로 나열한다.
- 칸은 호버 배경을 갖지 않는다(지금과 같음).

### 3-4. 주 줄 (`calendar-grid.tsx:269-271`)

- 주 줄들을 감싼 `div.flex.flex-1.flex-col` 은 그대로, 각 주 줄에 `flex-1` 을 더한다: `relative grid flex-1 grid-cols-7` + 지금의 `style={{ minHeight }}`. 남는 높이를 6주가 나눠 갖고, 높이가 모자라면 최소 높이 합만큼 넘쳐 그리드가 스크롤된다. 레인 배치는 줄 높이와 무관하므로(C-01) 수식이 그대로다.

### 3-5. 그룹 색 표시 결정 (A-7)

서버 값(`bg-red-500` 등 9종, `shared/constant/color.ts:1-11`)과 폴백 `bg-slate-400` 은 그대로 클래스 문자열로 쓴다. 바뀌는 것은 그 클래스를 어느 요소에 붙이느냐다.

대비 계산(Tailwind 설치본 `node_modules/tailwindcss/theme.css:15-218` 의 oklch 값을 sRGB 로 바꿔 WCAG 식으로 계산, 일회성 계산 스크립트는 저장소에 두지 않음). 막대 글자는 12px 라 4.5:1 이 기준이다.

| 색 | 흰 글자 / 채움 | 검은 글자(0.145) / 채움 | 15% 틴트 위 foreground 라이트 · 다크 | 15% 틴트 위 muted-foreground 라이트 · 다크 | 견본 대 카드 라이트 · 다크 |
| --- | --- | --- | --- | --- | --- |
| red | 3.82 | 5.18 | 15.9 · 14.1 | 5.26 · 6.11 | 3.82 · 4.69 |
| orange | 2.89 | 6.84 | 16.8 · 13.2 | 5.56 · 5.72 | 2.89 · 6.19 |
| amber | 2.15 | 9.23 | 17.6 · 12.4 | 5.82 · 5.37 | 2.15 · 8.35 |
| green | 2.22 | 8.90 | 17.3 · 12.7 | 5.72 · 5.46 | 2.22 · 8.06 |
| emerald | 2.46 | 8.03 | 17.2 · 12.9 | 5.67 · 5.55 | 2.46 · 7.27 |
| blue | 3.76 | 5.26 | 16.6 · 13.6 | 5.47 · 5.89 | 3.76 · 4.76 |
| indigo | 4.58 | 4.32 | 16.3 · 14.0 | 5.38 · 6.04 | 4.58 · 3.91 |
| purple | 4.12 | 4.81 | 16.3 · 13.9 | 5.38 · 6.01 | 4.12 · 4.35 |
| pink | 3.58 | 5.52 | 16.2 · 13.9 | 5.34 · 6.00 | 3.58 · 5.00 |
| slate-400(폴백) | 2.63 | 7.53 | 17.5 · 12.7 | 5.77 · 5.49 | 2.63 · 6.82 |

선택지

| 안 | 모양 | 장점 | 단점 |
| --- | --- | --- | --- |
| A 채움 유지 | 지금처럼 `bg-*-500` 채움 + `text-white` | 코드 변화 최소 | 흰 글자 4.5:1 통과가 indigo 하나뿐. 넓은 채도 면은 RULES 3절 · DT 2절 15-16행의 "면적이 큰 채움 대신 틴트 · 4px 강조선" 과 어긋남 |
| B 옅은 면 + 시작 쪽 색 줄(권고) | 막대 바탕 `bg-card` + 그룹 색 15% 층 + 시작 조각에 4px 그룹 색 줄, 글자 `text-foreground` | 모든 색 · 양 테마에서 글자 12:1 이상, 시간 글자 5.2:1 이상. Sharpening 상태색 문법(DT 2절 16행 "14~16% 틴트나 시작 쪽 4px")과 같다. 저장 클래스를 그대로 씀(매핑 상수 불필요) | 다크에서 15% 틴트가 옅다(화면 확인 후 15 ~ 20% 조정 여지). 이어지는 주의 조각은 틴트만 있다 |
| C 채움 + 색별 글자 | 채움 유지, 밝은 7색은 검은 글자 | 대비 통과(indigo 만 흰 글자) | 9색 x 글자색 매핑 상수 필요, 서버의 9색 밖 값은 매핑 불가. 넓은 채움 문제는 A 와 같음 |

권고는 B 다(12절 Q-1, CM Q-2 권고와 다름, 10-2 D-1). 표시 요소별 적용:

| 요소 | 안 B 의 모양 |
| --- | --- |
| 일정 막대 | 3-6 |
| 그룹 목록 견본 | `GroupSwatch`(10px 채움, 2-2) |
| 일정 메뉴 · 날짜 서랍 · 상세 견본 | `GroupSwatch`(메뉴는 `size-2`) |
| 색 선택기 · 편집 팝오버 그룹 선택 | `SwatchRadioItem`(24px 채움, 선택은 바깥 1px `ring-foreground` + 2px 틈, 11-1 F-6) |
| 드래그 복제본 · 리사이즈 미리보기 | 3-8 |

- 견본은 라이트 흰 바탕에서 밝은 5색이 3:1 에 못 미친다(표 마지막 열). 그룹 색은 식별 보조이고 그룹 이름이 함께 있어(행 · 메뉴 · 서랍 · 상세) 정보가 색에만 있지 않다. 받아들이고 기록한다(10-1 K-4).
- 안 A 를 고르면 바뀌는 곳은 3-6 · 3-8 의 막대 · 복제본 · 미리보기 클래스뿐이다(그 경우 `text-white` 유지, 시간 글자 `text-white/70`). 나머지 결정은 같다.

### 3-6. 일정 막대 (`calendar-event.tsx`)

```tsx
<div ref={setNodeRef} {...attributes} {...listeners} role='button' tabIndex={0} aria-label={...}
    className={cn(
        'group absolute isolate z-10 flex cursor-grab items-center overflow-hidden bg-card px-1.5 text-xs font-medium text-foreground transition-opacity select-none focus-visible:-outline-offset-1',
        isStart && 'rounded-s-[var(--sp-radius-control)] ps-2.5',
        isEnd && 'rounded-e-[var(--sp-radius-control)]',
        isSelected && 'outline outline-1 -outline-offset-1 outline-signal',
        isDragging && 'cursor-grabbing',
    )}
    style={style /* 지금 52-58행 그대로 */}
    onMouseDown={handleMouseDown} onContextMenu={(e) => onContextMenu(e, event)} onDoubleClick={(e) => onDoubleClick(e, event)}>
    <span aria-hidden='true' className={cn('pointer-events-none absolute inset-0 -z-10 opacity-15', colorClass)} />
    {isStart && <span aria-hidden='true' className={cn('pointer-events-none absolute inset-y-0 inset-s-0 w-1', colorClass)} />}
    {isStart && <ResizeHandle ... />}
    {isStart && (
        <span className='truncate'>
            {!event.isAllDay && event.startTime && <span className='me-1 hidden text-muted-foreground tabular-nums min-[900px]:inline'>{event.startTime}</span>}
            {event.title}
        </span>
    )}
    {isEnd && <ResizeHandle ... />}
</div>
```

- `colorClass = group?.color ?? GROUP_COLOR_FALLBACK`(지금 38행의 리터럴을 상수로).
- 색 층은 막대의 자식이다. 막대가 `absolute z-10` 이라 쌓임 맥락이고, `-z-10` 자식은 막대 바탕(`bg-card`) 위 · 글자 아래에 그려진다. `isolate` 는 이 전제를 명시한다. `overflow-hidden` 이 층을 모서리 반경으로 자른다. 손잡이는 막대 상자 안(`inset-y-0`, 폭 8px)이라 잘리지 않는다.
- 4px 색 줄은 RULES 4절 42,55행의 "시작 쪽 4px 강조선" 문법을 그룹 색에 쓴 것이다. 테두리(`border-s-4`)가 아니라 자식 층이라 막대 상자 크기 · 좌표가 바뀌지 않는다(C-03).
- 글자 `text-xs font-medium`(지금 `font-semibold` 흰색). 말줄임 `span` 에 `leading-none` 을 주지 않는다(PIT P-04).
- 시간: `text-muted-foreground tabular-nums`(RULES 2절 17행). `mr-1` → `me-1`. 900px 분기 그대로(F-064).
- 선택 표시(새 표시, 12절 Q-3): `selectedEventId === event.id` 면 signal 1px 안쪽 선. `useCalendar()` 에서 `selectedEventId` 를 읽는다(지금 막대는 `selectEvent` 만 읽음, 37행). 키보드 포커스는 전역 아웃라인(`ring` 색)이라 선택(signal)과 모양이 다르다(PIT F-09). 포커스와 선택이 겹치면 포커스 아웃라인이 보인다.
- `outline-none`(69행)을 지운다. 막대 층이 `overflow-hidden` 이라 바깥 아웃라인은 잘리므로 `-outline-offset-1`.
- 리사이즈 손잡이(141-157행): 바깥 `absolute inset-y-0 z-20 w-2 cursor-ew-resize opacity-0 transition-opacity group-hover:opacity-50 hover:opacity-100` + `inset-s-0` / `inset-e-0`, 안쪽 표시 `absolute inset-y-0 my-auto h-3 w-px bg-foreground/70` + `inset-s-0.5` / `inset-e-0.5`. `rounded-full` · `-translate-y-1/2` · `w-0.5` · `bg-white/80` 을 지운다(RULES 4절 41,57행, RULES 7절 117행). 투명이어도 포인터를 받는 것은 의도다(10-1 K-8). `aria-label` 은 `locale.resizeStart` · `locale.resizeEnd`. `onPointerEnter/Leave` · `onClick` 의 `stopPropagation` 은 그대로(C-07).
- `export { EVENT_GAP, EVENT_HEIGHT }` 재내보내기(23행)는 그리드가 쓰므로 그대로 둔다(C-01).

### 3-7. 더보기 (`calendar-grid.tsx:302-324`)

```tsx
<Button variant='ghost' size='xs' className='pointer-events-auto absolute z-20 min-w-0 justify-start overflow-hidden px-1.5 text-muted-foreground tabular-nums'
    style={{ top: ..., left: ..., width: ..., height: `${EVENT_HEIGHT}px` }} onClick={...}>
    <span className='truncate'>{locale.more(overflow.length)}</span>
</Button>
```

- `top` · `left` · `width` 수식 그대로. `height` 도 상수로 남겨 `EVENT_HEIGHT` 와 묶인 상태를 유지하고, `lineHeight`(315행)만 지운다(`xs` 가 이미 24px, `PKG/button.tsx:20`).
- 좁은 열(54px)에서 "+3개 더보기" 가 옆 칸으로 넘치던 것을 `truncate` 로 자른다. 4번째 레인 막대는 넘침 날짜에서 이미 빠지므로(`shared/lib/calendar-utils.ts:98-111`) 투명 버튼 아래에 막대가 겹치지 않는다.

### 3-8. 드래그 복제본 · 리사이즈 미리보기

- 복제본(`calendar-grid.tsx:360-371`): `relative isolate flex cursor-grabbing items-center overflow-hidden rounded-[var(--sp-radius-control)] border border-border bg-popover ps-2.5 pe-1.5 text-xs font-medium text-foreground` + 막대와 같은 색 층 · 시작 4px 줄. `style={{ height: EVENT_HEIGHT, minWidth: 120 }}` 그대로. `shadow-lg`(364행)를 지우고 `border-border` 로 떠 있음을 보인다(CM Q-9, RULES 4절 37-40행 허용 목록 밖). `isolate` 가 없으면 `-z-10` 층이 복제본 바탕 아래로 숨는다(`DragOverlay` 래퍼가 쌓임 맥락).
- 리사이즈 미리보기(326-354행): `pointer-events-none absolute z-20 overflow-hidden rounded-[var(--sp-radius-control)] border border-signal` + 자식 `absolute inset-0 opacity-30 {colorClass}` + 움직이는 끝의 표시 `absolute inset-y-1 w-px bg-foreground` + `inset-s-1` / `inset-e-1`. 테두리를 쓰는 이유: 자식 층이 안쪽 그림자(ring)를 덮지만 테두리 영역은 덮지 않는다. 좌표 수식 · 레인 그대로(C-01). 지금의 60% 채움보다 옅지만 signal 테두리가 범위를 표시한다.
- 원래 막대의 드래그 중 `opacity 0.3`(57행) 그대로.

### 3-9. 키 처리 · 메뉴 · 포커스 (그리드 파일)

- 키 가드(12절 Q-10, CM Q-14): `handleKeyDown`(83행) 맨 앞에 `if (!(e.target instanceof Node) || !e.currentTarget.contains(e.target)) return`. 오버레이가 모두 포털이 되어 DOM 자손이 아니므로 대화상자 · 팝오버 · 서랍 입력의 키가 그리드 동작을 일으키지 않는다(O-07). 막대(그리드 DOM 안)에 포커스가 있을 때의 Delete 는 그대로 동작한다.
- 일정 우클릭: 그리드는 막대 래퍼(286행 `div.pointer-events-auto`)를 `CalendarEventContextMenu` 의 `children` 으로 넘긴다(11-3 K-C1). `handleEventContextMenu`(126-131행)는 `selectEvent(event.id)` 만 남기고 `preventDefault` 와 `stopPropagation` 을 모두 지운다. `stopPropagation` 이 남으면 막대(자식)의 `contextmenu` 가 래퍼(부모) 트리거에 닿지 않아 메뉴가 열리지 않는다(CM 2-1 이 "stopPropagation 유지" 로 적은 것을 바로잡음, 10-2 D-4). 막대의 `contextmenu` 를 듣는 다른 조상은 없다(그리드 · 주 줄에 핸들러 없음, 249-271행).
- 포커스 복귀: 상세 · 편집 팝오버는 `PopoverContent onCloseAutoFocus` 를 막고(11-3 K-C2), 그리드의 `onClose` 콜백이 그리드 요소(`ref`)에 `focus()` 를 준다(CM 2-2 권고).
- 상태 · 핸들러 · dnd 로직(40-238행)은 위 세 가지 외에 바꾸지 않는다.

---

## 4. 오버레이

| 오버레이 | 파일 | 컴포넌트 | 크기 · 폭별 | 바뀌는 동작 |
| --- | --- | --- | --- | --- |
| 일정 폼 | `fc/calendar-event-form.tsx` | `Dialog` | 기본 `max-w-md`, 전 폭 가운데(`m-auto`), 높이 `max-h-[calc(100dvh-2rem)]`, 본문 스크롤. 푸터는 `sm` 미만 세로 역순 스택(`PKG/dialog.tsx:74`) | 낮은 화면에서 잘리던 것(O-12)이 스크롤로 풀림. 닫으면 연 요소로 포커스 복귀 |
| 일정 상세 | `fc/calendar-event-detail.tsx` | `Popover` + `PopoverAnchor virtualRef` | `w-64`, 포인터 좌표 아래 `sideOffset 8`, `collisionPadding 8` 로 380 에서도 화면 안 | 바깥 포커스 이동으로도 닫힘. 열림 · 닫힘 150ms 모션 |
| 일정 편집 | `fc/calendar-event-edit-popover.tsx` | 같음 | `w-72`, 높이 `max-h-(--radix-popover-content-available-height)`, 본문 스크롤 + 고정 푸터 | 같음. 400px 가정 상수(90행) 제거 |
| 일정 우클릭 메뉴 | `fc/calendar-context-menu.tsx` | `ContextMenu`(막대 래퍼마다 루트 하나) | `min-w-44`, 포인터 위치 | 화살표 키 이동 · 첫 글자 이동 생김. 터치 700ms 길게 누르기로 열림(막대는 dnd-kit 200ms 와 경쟁, R-2 미확인) |
| 그룹 우클릭 메뉴 | 2-2 | `ContextMenu` | 같음 | 같음. 그룹 행은 터치로 열림(O-20 일부 해소) |
| 일정 삭제 확인 | `fc/calendar-delete-dialog.tsx` | `AlertDialog` | `max-w-sm` | 바깥 클릭으로 닫히지 않음(Esc 는 닫힘), 첫 포커스 취소 |
| 날짜 서랍 | `fc/calendar-day-drawer.tsx` | 패키지 `Drawer`(아래) | `< sm` 전폭, `sm` 이상 `sm:mx-auto sm:max-w-xl sm:border-x`(고정 요소의 `inset-x-0` + 자동 여백으로 가운데, translate 없음) | 닫기 버튼이 생김. 손잡이 64px 끌어 닫기(`PKG/drawer.tsx`) |
| 그룹 폼 · 그룹 삭제 | 2-2 | `Dialog` · `AlertDialog` | `max-w-sm` | 삭제는 바깥 클릭으로 안 닫힘 |
| CalDAV 프로필 | 2-3 | `Dialog` | `max-w-md` | 없음 |
| 사이드바(모바일) | 1-2 | `Sheet` left | `w-72` | 1-4 |
| AI(`< lg`) | 5-5 | `Sheet` right | `w-full sm:max-w-md` | 1-5 |

### 4-1. 일정 폼

```tsx
<Dialog open onOpenChange={onOpenChange}>
    <DialogContent>
        <DialogHeader><DialogTitle>{editingEvent ? locale.editEvent : locale.newEvent}</DialogTitle></DialogHeader>
        <div className='grid min-h-0 gap-4 overflow-y-auto p-4'>
            <Field><FieldLabel htmlFor='event-title'>...</FieldLabel><Input id='event-title' aria-invalid={Boolean(errors.title)} autoFocus .../><FieldError>{errors.title}</FieldError></Field>
            <Field>... <Textarea id='event-description' rows={2} className='min-h-16 resize-none' /></Field>
            <Field>... 장소 Input</Field>
            <label className='flex w-fit items-center gap-2 text-xs'><Checkbox .../>{locale.allDay}</label>
            <div className='grid grid-cols-2 gap-3'>{/* 시작일 · 종료일 Field, 종료일 aria-invalid + FieldError */}</div>
            {!isAllDay && <div className='grid grid-cols-2 gap-3'>{/* 시작 · 종료 시간, 종료 시간 FieldError */}</div>}
            <Field><FieldLabel htmlFor='event-group'>...</FieldLabel><NativeSelect id='event-group' value={groupId} onChange={...}>{options}</NativeSelect></Field>
            <Field><span className='text-xs font-medium'>{locale.colorPicker}</span><ColorPicker value={color} onChange={setColor} label={locale.colorPicker} /></Field>
        </div>
        <DialogFooter>
            <Button variant='ghost' size='sm' onClick={() => onOpenChange(false)}>{locale.cancel}</Button>
            <Button size='sm' onClick={handleSubmit}>{locale.save}</Button>
        </DialogFooter>
    </DialogContent>
</Dialog>
```

- 오류 키 `errors.title` · `errors.endDate` · `errors.endTime` 과 `issue.path[0]` 수집(70-79행)은 그대로(C-11). `FieldError` 는 내용이 없으면 그리지 않는다(`PKG/field.tsx:37-50`).
- `form` 요소로 감싸지 않는다. 감싸면 Enter 제출이 새로 생긴다(F-076 "Enter 제출 없음").
- 날짜 · 시간은 네이티브 `Input type='date' / 'time'` 유지(CM 2절 13번). 380 에서 대화상자 안 폭 약 316px, 두 열 각 약 150px.
- `if (!open) return null` 과 `key` 재마운트 구조는 그대로(F-075 머리말).

### 4-2. 상세 팝오버

- 머리 `flex items-start gap-2 border-b border-border p-3`: `GroupSwatch colorClass={event.color ?? group?.color} className='mt-1'` + 제목 `min-w-0 text-sm font-semibold wrap-anywhere`.
- 본문 `flex flex-col gap-1 p-3 text-xs text-muted-foreground tabular-nums`: 날짜 · 시간 · 그룹 · 장소 · 설명(`whitespace-pre-wrap wrap-anywhere`) · 상태. 항목과 순서는 지금(64-70행)과 같고 이름표를 새로 붙이지 않는다.
- `PopoverContent side='bottom' align='start' sideOffset={8} className='w-64 p-0' onCloseAutoFocus={(e) => e.preventDefault()}`. 리스너(20-36행)와 좌표 보정(57-60행)을 지운다. 구분선이 든 표면이라 바깥 패딩 0, 영역별 패딩(RULES 4절 50행, PIT O-09).
- 바깥 닫기는 `Popover open onOpenChange={(isOpen) => !isOpen && onClose()}`.

### 4-3. 편집 팝오버

- `PopoverContent className='flex w-72 max-h-(--radix-popover-content-available-height) flex-col p-0'`, 본문 `grid min-h-0 gap-3 overflow-y-auto p-3`, 푸터 `flex shrink-0 justify-end gap-2 border-t border-border bg-muted/35 p-3`(`DialogFooter` 와 같은 값). 취소 `ghost sm`, 저장 `default sm`.
- 필드는 4-1 과 같은 `Field` 묶음. 제목 Enter 저장 유지(102행).
- 그룹 선택(145-157행): `RadioGroup value={groupId} onValueChange={setGroupId} aria-label={locale.group} className='flex flex-wrap gap-1.5'` + 그룹마다 `SwatchRadioItem value={g.id} colorClass={g.color} label={g.name}`. 접근성 이름이 생긴다(O-21). `groupId` 가 빈 값이면 아무것도 선택되지 않은 모양(지금과 같음). `ring-2 ring-offset-2`(152행)는 사라진다.
- 시간 · 종일 · 상태를 편집하지 않고 `isAllDay` 를 함께 보내는 저장 데이터(58-67행)는 그대로(C-13).

### 4-4. 일정 우클릭 메뉴 내용

- `ContextMenuLabel` 그룹 이동 → 그룹마다 `ContextMenuItem disabled={group.id === event.groupId}`(`GroupSwatch className='size-2'` + 이름 + 현재 그룹이면 `HugeiconsIcon icon={Tick02Icon} className='ms-auto'`) → `ContextMenuSeparator` → 일정 수정 → 일정 삭제(`text-destructive focus:bg-destructive/10 focus:text-destructive`). `✓` 문자(65행)를 아이콘으로.
- `ContextMenuContent onCloseAutoFocus={(e) => e.preventDefault()}`: 항목에서 연 비모달 팝오버가 트리거로 돌아가는 포커스 때문에 바로 닫히는 것을 막는다(CM 2-1 주의 4, `MAIL/features/compose/recipient-input.tsx:190`).
- 편집 앵커 좌표는 트리거의 `onContextMenu` 에서 저장해 `onEdit(event, point)` 로 넘긴다(지금 73행이 넘기는 값과 같음).

### 4-5. 삭제 확인 · 날짜 서랍

- 일정 삭제: `AlertDialog open onOpenChange` + `AlertDialogContent className='max-w-sm'` + `AlertDialogHeader`(제목 · 설명) + `AlertDialogFooter`(`AlertDialogCancel` · `AlertDialogAction onClick={onConfirm}`). props(`open, onOpenChange, onConfirm`)는 그대로.
- 날짜 서랍: `DrawerContent aria-describedby={undefined} className='tabular-nums sm:mx-auto sm:max-w-xl sm:border-x'` + `DrawerHeader > DrawerTitle`(`YYYY.MM.DD`) + `div.min-h-0.flex-1.overflow-y-auto` 안에 `Item title={event.title} leading={<GroupSwatch colorClass={group?.color} />} trailing={group && <span className='text-2xs text-muted-foreground'>{group.name}</span>} className='hover:bg-card'`(누를 수 없는 행이라 호버를 끔, CM 2절 11번). 빈 목록은 `Empty title={locale.noEvents} className='min-h-32'`. 숨긴 그룹 일정이 나오는 동작(BUG-5)은 그대로.

---

## 5. AI 패널 (`fa/*`, `widgets/ai-chat/*`)

### 5-1. 골격 (`fa/ai-chat-panel.tsx`)

```tsx
<aside aria-label={AI_LABEL.title}
    className={cn('relative flex min-h-0 flex-col bg-background', layout === 'inline' ? 'shrink-0' : 'h-full w-full')}
    style={layout === 'inline' ? { width } : undefined}>
    {layout === 'inline' && <div role='separator' ... />}
    <div className='flex h-sub-bar shrink-0 items-stretch justify-between border-b border-border'>
        <div className='flex min-w-0 items-center gap-2 ps-3'>
            <HugeiconsIcon icon={AiChat02Icon} className='size-4 shrink-0' />
            <h2 className='truncate text-xs leading-normal font-semibold'>{AI_LABEL.title}</h2>
        </div>
        <Button variant='ghost' size='bar-icon' aria-label={AI_LABEL.close} className='border-s border-border' onClick={onClose}>
            <HugeiconsIcon icon={Cancel01Icon} />
        </Button>
    </div>
    {hasModelBar && <div className='flex h-9 shrink-0 items-stretch border-b border-border'>{/* 5-2 */}</div>}
    <div ref={scrollRef} className='flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3'>{/* 5-3 */}</div>
    <AiChatInput isStreaming={isStreaming} onSend={onSend} onCancel={onCancel} />
</aside>
```

- 머리 40px(지금 `py-2` 약 44px, 84-108행)는 `lg` 이상에서 요일 줄 · 사이드바 머리와 `y = 84` 에 맞는다. 줄 끝 클러스터라 닫기 셀만 `border-s`.
- 지금 한 줄에 몰린 제목 · 선택기 · 새로고침 · 닫기(84-108행, 320px 에서 넘칠 수 있음)를 머리와 모델 바 두 줄로 나눈다(MAIL-LS 8-1 · 8-2 와 같은 분리).
- props 이름 · 개수는 그대로이고 `layout?: 'inline' | 'sheet'` 하나만 선택 prop 으로 더한다. T-01 의 `buildProps`(`tests/features/ai-chat/ai-chat-panel.test.tsx:15-32`)는 고칠 필요가 없다.

### 5-2. 모델 바 (`h-9`)

| 셀 | 조건 | 컴포넌트 |
| --- | --- | --- |
| 프로바이더 | `providers.length > 1` | `AiChatProviderSelect className='shrink-0 border-e border-border'`: `DropdownMenu` + 트리거 `Button variant='ghost' size='bar-sm' aria-label={AI_LABEL.provider}`(현재 이름 + `ArrowDown01Icon className='size-3 text-muted-foreground'`) + `DropdownMenuContent align='start' className='w-40'` + `DropdownMenuRadioGroup value onValueChange={onSelect}` + `DropdownMenuRadioItem`(`h-7`, `PKG/dropdown-menu.tsx:75-90`) |
| 모델 | `models.length > 0` | `AiChatModelSelect className='min-w-0 flex-1'`: 같은 구조, 트리거 `justify-between`, 이름 `truncate leading-normal`, 콘텐츠 `w-56`, `aria-label={AI_LABEL.model}` |
| 새로고침(아이콘) | `canRefreshModels && models.length > 0` | `Button variant='ghost' size='bar-icon' aria-label={AI_LABEL.refreshModels} disabled={isRefreshingModels} className='w-9 border-s border-border'`, 갱신 중 `Spinner className='size-3.5'`(기본 label '불러오는 중'), 아니면 `Refresh01Icon` |
| 새로고침(글자) | `canRefreshModels && models.length === 0` | `Button variant='ghost' size='bar-sm' disabled={isRefreshingModels} className='flex-1 justify-start'`{AI_LABEL.refreshModels} |

- `hasModelBar = providers.length > 1 || models.length > 0 || canRefreshModels`. 셋 다 아니면 빈 줄을 그리지 않는다.
- T-01 계약(C-16): ① 아이콘 버튼만 `aria-label` 이 "모델 목록 갱신" 이다. `Spinner` 에 같은 문구를 주지 않는다. ② 글자 버튼은 보이는 글자가 "모델 목록 갱신" 이다. ③ 둘 다 실제 `button` 의 `disabled`(패키지 `Button` 은 `disabled` 를 그대로 전달, `PKG/button.tsx` 하단).
- 팝오버 목록 + 수동 열림 상태(`ai-chat-*-select.tsx:18-23`)는 Radix 가 맡아 지운다. 선택 표시는 끝 쪽 체크(42행)에서 시작 쪽 작은 사각으로 바뀐다(CM 2-3).
- 모델이 없어도 첫 프로바이더가 바뀌지 않는 것은 지금과 같다(셀이 있으면 프로바이더 메뉴로 바꿀 수 있음).

### 5-3. 메시지 영역 (`fa/ai-chat-message.tsx`, 목록은 패널 안)

- 스크롤 영역은 로컬 유지(자동 하단 이동 69-72행 유지). `space-y-2`(109행) → `gap-3`. 패키지 `MessageScroller` 는 자동 스크롤이 없고 이동 버튼이 상시라 쓰지 않는다(CM 3절 9번).
- 빈 대화: `Empty icon={<HugeiconsIcon icon={AiChat02Icon} className='size-6' />} title={AI_LABEL.empty} className='flex-1 bg-background'`. 동작 버튼 없음.
- 사용자: `Bubble roleVariant='user' className='ms-auto w-fit max-w-[85%] whitespace-pre-wrap wrap-anywhere'`(`bg-muted`). 지금 `bg-primary` 채움(21행)은 neutral 에서 흑백 반전 면이 된다.
- 어시스턴트: `Bubble roleVariant='assistant' className='w-fit max-w-[85%] whitespace-pre-wrap wrap-anywhere'`(`bg-card`). 마크다운 렌더링은 지금처럼 없다.
- 생각 중: `Bubble className='flex w-fit items-center gap-2 text-muted-foreground'` 안에 `Spinner className='size-3.5' aria-hidden='true'` + 보이는 글자 `{AI_LABEL.thinking}…`. 보이는 글자를 남기는 이유: F-096 의 표시이고, 같은 문구를 Spinner 이름으로도 주면 두 번 읽힌다(CM 2-3 의 "label 로" 와 다름, 10-2 D-6).
- `break-words`(20행)는 `wrap-anywhere` 로(RULES 2절 27행). 메시지 key 가 index 인 것(113행)은 그대로.

### 5-4. 입력부 (`fa/ai-chat-input.tsx`)

```tsx
<form onSubmit={handleSubmit} className='flex shrink-0 flex-col gap-2 border-t border-border bg-card p-3'>
    <Textarea value={value} onChange={...} onKeyDown={handleKeyDown} rows={2} placeholder={AI_LABEL.placeholder} aria-label={AI_LABEL.placeholder}
        className='field-sizing-content max-h-32 min-h-16 w-full resize-none' />
    <div className='flex justify-end'>
        {isStreaming ? (
            <Button type='button' variant='outline' onClick={onCancel}><HugeiconsIcon icon={StopIcon} />{AI_LABEL.stop}</Button>
        ) : (
            <Button type='submit' variant='signal' disabled={!value.trim()}>{AI_LABEL.send}<HugeiconsIcon icon={SentIcon} /></Button>
        )}
    </div>
</form>
```

- 다줄 입력 옆에 버튼을 두지 않는다(RULES 5절 87행). 보내기 · 중지가 보이는 글자를 가져 접근성 이름이 지금 `aria-label`(44,48행)과 같은 문구가 된다. 보내기는 패널의 주 행동이라 `signal`(`MAIL/features/ai-chat/ai-chat-input.tsx:58-66` 과 같음, DT 2절 15행 "핵심 CTA").
- `handleKeyDown`: Enter 전송 · Shift+Enter 줄바꿈 · 비었거나 스트리밍 중 무시(25-30행) 그대로 + `if (event.nativeEvent.isComposing) return`(O-16, 12절 Q-5).
- `field-sizing-content` 로 2줄에서 시작해 `max-h-32` 까지 늘어난다(지금 1줄 고정, F-094). 동작이 아니라 크기 변화로 본다.

### 5-5. 폭별 형태와 Sheet (`widgets/ai-chat/ai-chat-sheet.tsx`, 새 파일)

```tsx
<Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent side='right' hasCloseButton={false} aria-describedby={undefined} className='w-full max-w-full p-0 sm:max-w-md'>
        <SheetTitle className='sr-only'>{AI_LABEL.title}</SheetTitle>
        <AiChatWidget today={today} layout='sheet' onClose={() => onOpenChange(false)} />
    </SheetContent>
</Sheet>
```

- `MAIL/widgets/ai-chat/ai-chat-sheet.tsx` 와 같은 구조. 닫기는 패널 머리 셀이 맡는다.
- 인라인과 Sheet 를 오가는 폭 경계(1024)를 열린 채 넘으면 위젯이 다시 마운트되어 대화가 사라진다(10-3 S-2).

---

## 6. 홈 · 소개 (`widgets/home/home-widget.tsx`, `widgets/about/about-widget.tsx`)

공통 머리 바(두 위젯에 같은 마크업, 1파일 1컴포넌트라 각자 그린다):

```tsx
<header data-sticky-chrome='header' className='sticky top-0 z-30 flex h-header-mobile items-stretch border-b border-border bg-sidebar md:h-header'>
    <Link href='/' className='flex items-center ps-3 text-sm font-semibold tracking-tight md:ps-4'>bcalendar</Link>
    <nav className='ms-auto flex items-stretch'>
        <Button variant='ghost' size='bar-sm' asChild className='border-s border-border text-muted-foreground hover:text-foreground'><Link href='/about'>{ko.about}</Link></Button>
        <Button variant='ghost' size='bar-sm' asChild className='border-s border-border'><Link href={authHref}>{ko.getStarted}</Link></Button>
    </nav>
</header>
```

- `fixed` + `bg-background/80 backdrop-blur-sm`(home 21행, about 17행) → `sticky` 불투명 `bg-sidebar`. `fixed` 가 아니라서 about 의 `pt-14`(37행) 보정을 지운다. 바 셀이 머리 높이를 채운다(RULES 5절 78-80행). 내용 폭 제한(`max-w-5xl`)을 두지 않고 바를 전폭으로 둔다.
- 소개 페이지의 "소개" 링크는 `aria-current='page'` + `text-foreground`(F-016 의 강조, 배경으로 표시하지 않음, PIT F-09). 소개의 "시작하기" 는 지금처럼 항상 `/login`(F-016, O-23).
- 모션: framer-motion 을 지우고 정적으로 그린다(CM Q-1). 유지로 정해지면 `MotionConfig reducedMotion='user'` + 0.18초 이하.

홈 본문

| 구역 | 클래스 | 내용 |
| --- | --- | --- |
| 히어로 | `section.flex.min-h-[calc(100dvh-2.5rem)].md:min-h-[calc(100dvh-2.75rem)].flex-col.items-center.justify-center.gap-4.border-b.border-border.px-6.text-center` | 보조 문구 `Typography variant='eyebrow'` 값, 제목 `h1 text-2xl font-semibold tracking-tight sm:text-3xl`(`Typography display`, 지금 `text-4xl sm:text-6xl font-bold` 48행), 강조어 `text-signal`(CM Q-8), 설명 `max-w-md text-sm text-muted-foreground`, 버튼 묶음 `flex flex-col gap-2 sm:flex-row`(RULES 6절 93행) — "무료로 시작" `size='lg'`(default), "더 알아보기" `outline lg` |
| 기능 카드 | `section.grid.gap-px.border-b.border-border.bg-border.sm:grid-cols-3` | 칸 `flex flex-col gap-2 bg-card p-6`, `h3 text-sm font-semibold`, `p text-xs leading-relaxed text-muted-foreground`(DM 3절 29행 헤어라인 묶음). 행 높이를 늘리지 않는다(RULES 6절 96행) |
| 푸터 | `footer.flex.h-sub-bar.items-center.justify-center.text-2xs.text-muted-foreground.tabular-nums` | "© 2026 bcalendar". 위 선은 기능 카드 `border-b` 가 소유 |

- 페이지 루트 `flex min-h-dvh flex-col bg-background`, 본문 `main.flex-1`. 각 구역이 자기 아래 선을 소유하고 푸터는 선을 갖지 않는다(이중 선 방지).
- 2560 · 3840 에서 기능 카드 3칸이 전폭으로 늘어난다. 히어로는 가운데 정렬 블록이라 RULES 6절 94행의 "좌상단 단일 열 방치" 에 해당하지 않는다.

소개 본문

| 구역 | 클래스 | 내용 |
| --- | --- | --- |
| 히어로 | `section.flex.min-h-[60dvh].flex-col.items-center.justify-center.gap-4.border-b.border-border.px-6.text-center` | `h1 text-2xl font-semibold tracking-tight sm:text-3xl`, 설명 `max-w-lg text-sm text-muted-foreground` |
| 상세 4블록 | `section.grid.gap-px.border-b.border-border.bg-border.md:grid-cols-2` | 칸 `flex flex-col gap-2 bg-card p-6`, `h2 text-sm font-semibold`, `p text-xs leading-relaxed text-muted-foreground`. 지금 `max-w-3xl` 한 열(51행)을 2 x 2 로(RULES 6절 94행) |
| 시작 유도 | `section.flex.flex-col.items-center.gap-3.border-b.border-border.px-6.py-16.text-center` | `h2 text-lg font-semibold tracking-tight`(지금 `text-2xl font-bold` 71행), 설명, "무료로 시작" `lg` → `/login` |
| 푸터 | 홈과 같음 | |

- 크기 클래스가 없던 글자는 `reset.css` 의 12px 기본(CM 4-1)이 되지 않게 모두 크기를 명시한다.

---

## 7. 로그인 (`widgets/login/login-widget.tsx`)

```tsx
<main className='grid min-h-dvh place-items-center bg-background p-4'>
    <section className='w-full max-w-sm border border-border bg-card'>
        <div className='flex h-10 items-center border-b border-border px-4'><h1 className='text-sm font-semibold'>bcalendar</h1></div>
        <div className='flex flex-col gap-3 p-4'>
            <p className='text-xs text-muted-foreground'>{ko.loginDescription}</p>
            <Button variant='outline' size='lg' className='w-full' onClick={handleGitHub}><GithubSvg className='size-4' aria-hidden='true' />{ko.loginWithGithub}</Button>
            <Button variant='outline' size='lg' className='w-full' onClick={handleGoogle}><GoogleSvg className='size-4' aria-hidden='true' />{ko.loginWithGoogle}</Button>
        </div>
    </section>
</main>
```

- `MAIL/app/[locale]/login/page.tsx:39-53` 모양. 구조 표면 반경 0 · 그림자 없음 · 머리 풀블리드 선(RULES 1 · 4절). `text-2xl font-bold`(27행) → `text-sm font-semibold`.
- svg 는 `size-4` 를 줘야 버튼의 14px 강제(`[&_svg:not([class*="size-"])]`)를 피한다(CM 1-1). `aria-hidden` 추가(F-022 지적). Google 로고 hex 4개는 상표색 예외.
- 진행 · 실패 표시를 새로 만들지 않는다(F-024, A-1). mail 의 "홈으로" 링크도 더하지 않는다.
- 가운데 카드 하나는 RULES 6절 빈 사분면과 부딪히지만 장식 패널을 더하지 않는다(MAIL-LS 13-2 C-7 과 같은 판단).

---

## 8. 로딩 · 빈 · 오류 상태

| 상태 | 위치 | 표시 |
| --- | --- | --- |
| 서버 첫 로딩(F-100) | `fc/calendar-loading.tsx` | 실제 셸과 같은 구조의 `Skeleton`: 헤더 바(높이 40/44, `bg-sidebar border-b`, `md` 이상 브랜드 칸 `w-rail border-e` 안 `Skeleton h-3 w-20`, 제목 자리 `Skeleton h-3 w-24`) → 본문 행: 사이드바(`hidden w-rail border-e border-sidebar-border bg-sidebar md:flex`, 머리 `h-sub-bar border-b` + `Skeleton m-3 h-44`) + 본문(요일 줄 `h-8 md:h-sub-bar border-b bg-card` 7칸 각 `Skeleton h-2.5 w-4`, 6주 `flex-1` 줄 x 7칸 `min-h-[120px] border-e border-b bg-card` 마지막 열 · 주 선 제외, 칸 오른쪽 위 `Skeleton h-3 w-4`). 루트 `flex h-dvh flex-col`. 칸의 `animate-pulse bg-muted/20`(10행)은 지운다(`Skeleton` 이 스스로 깜빡임). O-18 해소 |
| 월 이동 로딩(F-101) | - | 표시 없음 그대로(BUG-7, A-1) |
| 그리드 빈 상태(F-102) | - | 빈 문구 없음 그대로. 일정이 없어도 그리드가 결과 화면이다 |
| 서랍 빈 상태 | 4-5 | `Empty title={locale.noEvents}` |
| AI 빈 대화 | 5-3 | `Empty` |
| 렌더 오류(F-035) | `fc/calendar-error-boundary.tsx` | `div role='alert' className='flex min-h-dvh flex-col items-center justify-center gap-2.5 bg-background p-6 text-center'` > `h1 className='text-sm font-semibold'`{fallbackMessage ?? locale.errorOccurred} + `Button variant='outline' size='sm'`{locale.retry}. 화면 전체를 대신하므로 `Empty`(제목이 `p`) 대신 같은 값으로 조립해 `h1` 을 둔다(PIT A-12). 대체 영역이 페이지 전체라 `h-full`(26행) → `min-h-dvh`. `componentDidCatch` 로그는 그대로 |
| 쓰이지 않는 `CalendarEmpty` · `CalendarError` | `fc/calendar-empty.tsx`, `fc/calendar-error.tsx` | 고치지 않고 정리 단계에서 삭제(CM Q-13, 확인 후) |
| 서버 컴포넌트 예외 · 조회 실패 | - | `error.tsx` 를 만들지 않는다(O-19, A-1) |

---

## 9. 기능 보존 표

"새 위치" 의 절 번호는 이 문서의 절이다. "그대로" 는 위치 · 동작 모두 지금과 같다는 뜻이다.

| F | 기능 | 새 위치 | 달라지는 점 |
| --- | --- | --- | --- |
| F-001 | 테마 3단 | 기반(`shared/ui/theme-provider.tsx`) | `attribute` 가 `['class', 'data-theme']`(A-4). 동작 그대로 |
| F-002 | `d` 키 전환 | 같음 | 그대로 |
| F-003 | 토스트 | 기반(`app/layout.tsx`) 패키지 `Toaster` | `richColors` 제거, 닫기 버튼 · 시작 쪽 4px 상태 줄 생김, 다크 테마를 따름(O-02 해소) |
| F-004 | 메타데이터 | `app/layout.tsx` | 그대로 |
| F-005 | 글꼴 | 기반 | `next/font/local` 제거, `--sp-font-sans`(A-5) |
| F-006 | 전역 border · tabular-nums | 테마 `@layer base`(`theme.css:115-126`) + 1-2 셸 루트 · 포털 표면 클래스 | 숫자 고정폭은 클래스로 옮김 |
| F-007 ~ F-009 | 인증 가드 · 쿼리 기본값 · 보안 헤더 | 화면 밖 | 그대로 |
| F-010 | 라우트 | 그대로 | 그대로 |
| F-011 | 홈 상단 내비 | 6 머리 바 | `fixed` + blur → `sticky` 불투명, 링크가 바 셀 |
| F-012 | 세션 기반 행선지 | 6 | 그대로 |
| F-013 | 홈 히어로 | 6 | 제목 크기 축소 · 강조어 `text-signal` · 등장 모션 제거(Q-6) |
| F-014 | 기능 카드 3장 | 6 헤어라인 격자 | 진입 모션 제거 |
| F-015 | 푸터 | 6 | `h-sub-bar` 줄 |
| F-016 | 소개 내비 | 6 | "소개" 가 `aria-current`, 시작하기 `/login` 그대로 |
| F-017 | 소개 히어로 | 6 | 크기 · 모션 |
| F-018 | 상세 4블록 | 6 | 한 열 → `md` 이상 2 x 2 |
| F-019 | 하단 CTA | 6 | 크기 |
| F-020 | 소개 푸터 | 6 | 홈과 같음 |
| F-021 | 로그인 카드 | 7 | 머리 줄이 있는 카드, 모션 제거 |
| F-022 · F-023 | GitHub · Google 로그인 | 7 | 버튼 `lg`, svg `aria-hidden` |
| F-024 | 로그인 진행 · 실패 표시 없음 | 7 | 그대로 |
| F-025 | 페이지 로딩 | 8 | 스켈레톤이 실제 구조와 같음 |
| F-026 | 초기 상태 · 그룹 필터 | 로직 | 그대로 |
| F-027 | 월 제목 | 1-3 `h1` | `text-xl` → `text-sm`, `aria-live` 유지, 도구 막대 이름 한국어 |
| F-028 | 이전 · 다음 달 | 1-3 줄 끝 셀 | `bar-icon`, 이름 한국어 |
| F-029 | 오늘 | 1-3 | `bar-sm` 셀 |
| F-030 | 햄버거 | 1-3 첫 셀(`< md`) | `Menu01Icon`, 이름 "사이드바 열기" |
| F-031 | 데스크톱 사이드바 | 1-4, 2 | 폭 224 → 256 |
| F-032 | 모바일 사이드바 서랍 | 1-2 왼쪽 `Sheet` | 아래 시트 → 왼쪽 시트, 끌어 닫기 없음 · 닫기 셀 생김, 내보내기 없음 그대로 |
| F-033 | AI 토글 | 1-3 `Toggle bar` 셀 | 켜짐이 반전 채움, `aria-pressed` 유지 |
| F-034 | 월 이동 중 데이터 대체 | 로직 | 그대로 |
| F-035 | 에러 경계 | 8 | `h1` + 재시도, 화면 높이 채움 |
| F-036 | 낙관적 갱신 | 로직 | 그대로 |
| F-037 | 그리드 범위 계산 | 로직 | 그대로 |
| F-038 | 미니 달력 표시 | 2-1 | 머리 바 + 본문, 오늘 2px 반경, 여전히 누를 수 없음 |
| F-039 | 미니 달력 이전 · 다음 | 2-1 머리 셀 | `bar-icon`, 접근성 이름 생김 |
| F-040 | 그룹 목록 | 2-2 | 머리 `h-8` 고정 + 목록만 스크롤, 행 `h-7`, 0개면 표시 없음 그대로 |
| F-041 | 표시 토글 | 2-2 행 버튼 | 그대로(`role='checkbox'`) |
| F-042 | 그룹 색 표현 | 2-2 | 색 견본이 항상 보이고 켜짐 · 꺼짐은 중립 체크 상자 |
| F-043 | 그룹 만들기 | 2-2 `+` `icon-xs` + `Dialog` | `+` 에 이름 "새 그룹", 이름 입력에 `aria-label` |
| F-044 | 그룹 고치기 | 2-2 `ContextMenu` | 터치 길게 누르기로도 열림 |
| F-045 | 그룹 지우기 | 2-2 `AlertDialog` | 바깥 클릭으로 안 닫힘, 취소 `ghost` |
| F-046 | 그룹 메뉴 | 2-2 `ContextMenu` | 위치 · 닫기를 Radix 가 맡음, 화살표 키 이동 생김 |
| F-047 | 색 선택 | 기반 `ColorPicker`(`RadioGroup`) | Tab 한 번 + 방향키 선택, 이름 한국어, 선택 표시가 바깥 1px 선 |
| F-048 | 그룹 없는 일정 | `GROUP_COLOR_FALLBACK` | 리터럴 5곳 → 상수 · `GroupSwatch` |
| F-049 | 그리드 컨테이너 | 3-2 | 키보드 포커스가 1px 안쪽 아웃라인으로 보임, 이름 한국어 |
| F-050 | 요일 줄 | 3-2 | 고정(`sticky`), 높이 32/40, 주말 토큰색, `row`/`columnheader` |
| F-051 | 주 줄 | 3-4 | `flex-1` 로 남는 높이 채움, 최소 높이 수식 그대로 |
| F-052 | 날짜 칸 | 3-3 | 선 `border-e/b`, 마지막 열 · 주 선 없음 |
| F-053 | 오늘 표시 | 3-3 | 원 → 2px 반경 칩 |
| F-054 | 주말 색 | 3-3 | `text-destructive` · `text-info` |
| F-055 | 다른 달 날짜 | 3-3 | `bg-background`, 숫자 `text-muted-foreground` |
| F-056 | 선택 날짜 | 3-3 | `bg-selection`(뚜렷해짐) |
| F-057 | 방향키 이동 | 3-9 | 그대로 + 오버레이 입력의 방향키는 그리드로 가지 않음 |
| F-058 | Enter 새 일정 | 3-9 | 그대로(같은 가드) |
| F-059 | 더블클릭 새 일정 | 로직 | 그대로 |
| F-060 | 드롭 대상 하이라이트 | 3-3 | `bg-muted` + signal 1px 안쪽 선 |
| F-061 | Delete · Backspace | 3-9 | 그대로(오버레이 입력에서는 열리지 않음, O-07 해소) |
| F-062 | Esc | 3-9 | 그대로 |
| F-063 | 막대 표시 | 3-5, 3-6 | 채움 → 옅은 면 + 시작 4px 줄, 글자 `foreground medium`(Q-1). 수식 그대로 |
| F-064 | 시간 표시 | 3-6 | 색만 `muted-foreground`, 900px 분기 그대로 |
| F-065 | 막대 선택 | 3-6 | 선택 막대에 signal 1px 선이 보임(Q-3) |
| F-066 | 드래그 이동 | 3-8 | 복제본 모양(그림자 없음, 테두리), 동작 그대로 |
| F-067 | 양끝 리사이즈 | 3-6 | 손잡이 표시 1px, 이름 한국어 |
| F-068 | 리사이즈 미리보기 | 3-8 | 30% 색 + signal 테두리 |
| F-069 | 이동 미리보기 | 로직 | 그대로 |
| F-070 | 일정 우클릭 | 3-9, 4-4 `ContextMenu` | 트리거가 막대 래퍼 |
| F-071 | 일정 메뉴 내용 | 4-4 | 같은 항목, `✓` → 아이콘, 화살표 키 이동 |
| F-072 | 더블클릭 상세 | 4-2 `Popover` | 바깥 포커스로도 닫힘 |
| F-073 | 더보기 | 3-7 `Button ghost xs` | 좁은 열에서 말줄임, 위치 그대로 |
| F-074 | 날짜 서랍 | 4-5 패키지 `Drawer` | 행 `Item`, 빈 상태 `Empty`, `sm` 이상 가운데 `max-w-xl`, 닫기 버튼 생김. 숨긴 그룹 포함 그대로 |
| F-075 | 일정 폼 필드 | 4-1 `Dialog` | `Field` · `Textarea` · `NativeSelect` · `RadioGroup`, 본문 스크롤 |
| F-076 | 폼 검증 | 4-1 | 오류가 `FieldError`(role=alert) + `aria-invalid`, 문구 · 키 그대로 |
| F-077 | 저장 | 4-1 | 그대로 |
| F-078 | 상세 팝오버 | 4-2 | 가상 앵커 `Popover`, 머리 · 본문 구분선 |
| F-079 | 편집 팝오버 | 4-3 | 가상 앵커 `Popover`, 본문 스크롤 · 고정 푸터, 그룹 견본에 이름 |
| F-080 | 폼 수정 모드(도달 불가) | 4-1 | 그대로(코드 유지) |
| F-081 | 일정 삭제 확인 | 4-5 `AlertDialog` | 바깥 클릭으로 안 닫힘 |
| F-082 | 수정 실패 되돌림 | 로직 | 그대로 |
| F-083 | 내보내기 섹션 | 2-3 사이드바 아래 구역 | `border-t` 구역, 소제목 `h2`. 모바일 없음 그대로 |
| F-084 | CalDAV 프로필 버튼 | 2-3 | `outline sm w-full` |
| F-085 | CalDAV 대화상자 | 2-3 `Dialog` | 본문 `p-4`, 읽기 전용 칸 `Label htmlFor` |
| F-086 | `.ics` 다운로드 | 2-3 | 그대로(`asChild` `a`) |
| F-087 | AI 노출 조건 | 1-2 | 그대로 |
| F-088 | AI 열기 · 닫기 | 1-5, 5-1 | 닫기 셀, `< lg` 에서는 Sheet 바깥 · Esc 로도 닫힘. 닫으면 사라짐 그대로 |
| F-089 | AI 패널 배치 | 1-5 | `>= lg` 인라인, `< lg` 오른쪽 Sheet(O-15 해소) |
| F-090 | AI 폭 조절 | 1-5 | `>= lg` 에만, 1px 선 손잡이, 수식 그대로 |
| F-091 | 프로바이더 선택 | 5-2 | `DropdownMenu` 라디오, 모델 바 셀 |
| F-092 | 모델 선택 | 5-2 | 같음 |
| F-093 | 모델 새로고침 | 5-2 | 모델 바 셀, T-01 계약 유지 |
| F-094 | 메시지 입력 | 5-4 | 2줄 시작 자동 높이, IME 조합 중 Enter 무시(Q-5) |
| F-095 | 전송 · 중지 버튼 | 5-4 | 입력 아래 줄 끝, 글자 + 아이콘 |
| F-096 | 대화 표시 | 5-3 `Bubble` | 사용자 말풍선이 `bg-muted`, 생각 중 Spinner + 글자, 빈 대화 `Empty` |
| F-097 ~ F-099 | 스트리밍 · 취소 · 오류 | 로직 | 그대로 |
| F-100 | 서버 로딩 | 8 | 구조 일치 스켈레톤 |
| F-101 | 월 이동 로딩 | 8 | 없음 그대로 |
| F-102 | 빈 상태 | 8 | 그대로 |
| F-103 | 오류 상태 | 8 | 그대로 |
| F-104 | 진행 표시 없음 | - | 그대로 |

---

## 10. 충돌 · 의심점

### 10-1. Sharpening 규칙과 기존 동작이 부딪히는 곳

| ID | 규칙 | Calendar 의 필요 | 절충 |
| --- | --- | --- | --- |
| K-1 | 모바일은 문서 스크롤 + 주 헤더만 sticky(RULES 5절 68행, LS 2절 17행) | 그리드가 스크롤 컨테이너이고 드래그 · 복제본 · 키 처리가 그 안에 묶임(C-15, C-18) | 모바일도 고정 셸. 고정 크롬 합 40(헤더) + 32(요일 줄, 그리드 안 sticky) = 72px |
| K-2 | 브레이크포인트 목록(RULES 6절 94행) | 일정 시간 표시가 `min-[900px]`(F-064) | 그대로 둔다. `lg` 로 바꾸면 900 ~ 1023 에서 시간이 사라진다 |
| K-3 | 격자 틈 `gap-px bg-border`(RULES 4절 41행, DM 3절 29행) | 열 수식이 틈 없는 7등분 전제(C-03) | 칸 테두리 `border-e/b` 로 그리고 마지막 열 · 주는 선을 뺀다(RULES 4절 54행의 칸 테두리 방식) |
| K-4 | 색은 토큰만(RULES 3절 32행) · 비텍스트 대비 | 그룹 색은 서버 데이터(A-7) | 9색과 폴백만 예외로 쓰고 글자는 토큰 색(3-5 안 B). 라이트에서 밝은 견본 5색이 흰 바탕 대비 3:1 미만이지만 이름이 함께 있어 정보가 색에만 있지 않다 |
| K-5 | 4상태(RULES 7절 107행, LS 3절) | 그룹 0개 · 월 이동 로딩 · 그리드 빈 상태가 지금 표시 없음 | A-1 로 새 문구 · 로딩을 만들지 않는다 |
| K-6 | `app/` · `widgets/` 는 Server Component(RULES 7절 123행) | 위젯 전체가 클라이언트 상태에 묶임 | 지금 경계 유지(MAIL-LS C-4) |
| K-7 | 그림자는 허용 목록만(RULES 4절 37-40행) | 드래그 복제본이 떠 있는 표면 | 그림자 대신 `border-border` + `bg-popover` |
| K-8 | 숨긴 컨트롤은 `pointer-events: none`(RULES 7절 111행) | 리사이즈 손잡이는 투명 상태에서 포인터를 받아야 커서 · 드래그가 됨(F-067) | 의도된 예외. 막대 호버 때 50%, 손잡이 호버 때 100% 로 드러난다 |
| K-9 | 셀 단위 2px 금지 | 드롭 대상 signal 선이 위 · 시작 쪽에서 이웃 칸의 회색 선과 붙어 2px 처럼 보인다 | 드래그 중에만 생기는 상태 표시라 받아들인다(화면 확인) |
| K-10 | 아이콘 체계 | 앱 hugeicons, 패키지 내부 lucide(대화상자 · 서랍 닫기, 메뉴 선택 표시) | A-6 그대로, 선 굵기 차이 남음(MAIL-LS C-11) |
| K-11 | 문서 스크롤바 숨김(PIT E-27) | 홈 · 소개는 문서 스크롤 | 스크롤 위치 표시를 새로 만들지 않는다(mail 과 같음) |

### 10-2. 앞 단계 문서(CM)와 다르게 정한 곳

| ID | CM | 이 문서 | 이유 |
| --- | --- | --- | --- |
| D-1 | Q-2 막대 채움 유지 + 흰 글자 | 옅은 면 + 시작 4px 줄 + `text-foreground`(3-5 안 B) | 흰 글자 4.5:1 통과가 1/9, Sharpening 의 틴트 · 강조선 문법 |
| D-2 | 2절 6번 그룹 토글 견본 하나(켜짐 채움 + 흰 체크, 꺼짐 테두리) | 중립 체크 상자 + 항상 보이는 견본 | 밝은 색 위 흰 체크 대비, 숨긴 그룹의 색 소실(O-25) |
| D-3 | 2절 7번 미니 달력 이동 `outline icon-xs` | `h-sub-bar` 머리의 `bar-icon` 셀 | `y = 84` 수평선 정합(RULES 5절 74행) |
| D-4 | 2-1 "일정 핸들러는 selectEvent · stopPropagation · 좌표 저장만 남긴다" | `stopPropagation` 도 지운다 | 트리거가 막대의 부모 래퍼라 전파를 막으면 메뉴가 열리지 않는다 |
| D-5 | 2-3 토글 `Button` + `aria-pressed:bg-muted` | 패키지 `Toggle size='bar'` | 헤더 바 셀 문법, mail 헤더 AI 셀과 같은 모양 |
| D-6 | 2-3 생각 중 `Spinner label={AI_LABEL.thinking}` | Spinner 는 숨기고 보이는 글자 유지 | F-096 의 보이는 표시 유지, 이중 낭독 방지 |
| D-7 | 2-3 AI 입력 버튼 크기 미정 | 글자 + 아이콘 `default` 크기, 보내기 `signal` | mail 입력부와 같음 |
| D-8 | 1-4 Sheet 제목 + `SheetDescription`(sr-only) | `aria-describedby={undefined}` | 새 문구 키를 줄임, mail AI Sheet 와 같음 |

### 10-3. 설계 중 발견한 의심점 (미검증, 화면 확인 단계로 넘김)

- S-1 사이드바 Sheet 를 연 채 창을 `md` 이상으로 넓히면 `SheetContent` 는 `md:hidden` 으로 숨지만 오버레이(`bg-black/55`)는 남는다. 지금 vaul 서랍(`calendar-widget.tsx:117`)도 같은 구조다. 패키지 `Sidebar` 도 같다(`PKG/sidebar.tsx:84`).
- S-2 AI 를 연 채 1024px 경계를 넘으면 인라인 ↔ Sheet 로 다시 마운트되어 대화가 사라진다(새 경로, 1-5).
- S-3 일정 막대의 터치 길게 누르기: dnd-kit TouchSensor 200ms 와 Radix ContextMenu 700ms 가 겹친다(CM R-2). 메뉴가 열리는지 · 드래그와 같이 일어나는지 기기 확인 필요.
- S-4 ContextMenu 의 `onCloseAutoFocus` 를 막으면 "일정 삭제" 로 연 `AlertDialog` 의 여는 요소가 `body` 가 되어 닫힌 뒤 포커스가 그리드로 돌아오지 않을 수 있다(`PKG/../internal/use-opener-focus.ts`). 필요하면 삭제 확인의 `onOpenChange(false)` 에서도 그리드에 포커스를 준다(C1 안에서 해결).
- S-5 `tailwind-merge` 가 `w-rail` · `h-sub-bar` · `h-header` 를 같은 그룹으로 보는지 미확인(CM 7-3). 이 문서는 토큰 클래스와 기본 클래스를 같은 요소에서 덮어쓰지 않게 배치했다(1-4 사이드바 폭, 요일 줄 `h-8 md:h-sub-bar` 는 반응형 접두가 달라 충돌 없음).
- S-6 다크 테마에서 15% 틴트 막대가 카드 칸과 충분히 구분되는지(3-5). 부족하면 20% 까지 올린다(RULES 상태 틴트 14 ~ 16% 범위를 넘는 점은 기록).
- S-7 `Toggle` 의 켜짐 반전 채움이 `bg-sidebar` 헤더에서 과하게 튀는지(mail 은 받아들임).

---

## 11. 구현 묶음

### 11-1. 기반 (묶음 시작 전, 한 담당이 순서대로)

| 단계 | 파일 | 내용 |
| --- | --- | --- |
| F-1 전역 CSS | `app/globals.css` | CM 4-1 의 import 5줄 + 전환용 2줄(`tw-animate-css`, `shadcn/tailwind.css`). 나머지 삭제 |
| F-2 루트 레이아웃 | `app/layout.tsx` | CM 4-2 그대로(`data-palette='neutral' data-radius='micro' data-scroll-behavior='smooth'`, 패키지 `Toaster` · `TooltipProvider`, `next/font` 제거) |
| F-3 테마 | `shared/ui/theme-provider.tsx` | `attribute={['class', 'data-theme']}` 한 줄 |
| F-4 팝오버 앵커 | `shared/ui/popover-anchor.tsx`(새) | CM 2-2 코드. `FC<ComponentProps<typeof RadixPopover.Anchor>>` |
| F-5 그룹 견본 | `shared/ui/group-swatch.tsx`(새) | `GroupSwatch: FC<{ colorClass?: string; className?: string }>` → `<span aria-hidden='true' className={cn('size-2.5 shrink-0 rounded-none', colorClass ?? GROUP_COLOR_FALLBACK, className)} />` |
| F-6 견본 라디오 | `shared/ui/swatch-radio-item.tsx`(새) | `SwatchRadioItem: FC<{ value: string; colorClass: string; label: string; className?: string }>` → 패키지 `RadioGroupItem value aria-label={label} className={cn('size-6 border-transparent data-[state=checked]:ring-1 data-[state=checked]:ring-foreground data-[state=checked]:ring-offset-2 data-[state=checked]:ring-offset-popover', colorClass, className)}`. 쓰이는 표면(대화상자 · 팝오버)이 모두 `bg-popover` 라 오프셋 색이 맞다. 포커스는 패키지의 `focus-visible:border-ring` 그대로 |
| F-7 색 선택기 | `shared/ui/color-picker.tsx` | API 그대로 `{ value?: string; onChange: (color: EventColor) => void; label?: string }`. 내부 `RadioGroup value={value ?? ''} onValueChange={(next) => isEventColor(next) && onChange(next)} aria-label={label} className='flex flex-wrap gap-1.5'` + `SwatchRadioItem` 9개(`label={EVENT_COLOR_LABEL[color]}`) |
| F-8 색 상수 | `shared/constant/color.ts` | `EVENT_COLORS` 그대로 + `GROUP_COLOR_FALLBACK = 'bg-slate-400'` + `EVENT_COLOR_LABEL`(빨강 · 주황 · 호박 · 초록 · 에메랄드 · 파랑 · 남색 · 보라 · 분홍, `satisfies Record<EventColor, string>`) + `isEventColor = (value: string): value is EventColor => ...` |
| F-9 앱 이름 | `shared/constant/app.ts`(새) | `APP_NAME = 'bcalendar'` |
| F-10 AI 상수 | `shared/constant/ai.ts` | `AI_PANEL_INLINE_MEDIA_QUERY = '(min-width: 64rem)'` |
| F-11 문구 키 | `entities/calendar/types.ts`(`CalendarLocale`, 87-155행), `shared/lib/i18n.ts`(ko 3-71 · en 73-141 · ja 143-211행) | 8개 키를 세 로케일에 함께(C-17, T-04): `prevMonth` 이전 달 / Previous month / 前の月, `nextMonth` 다음 달 / Next month / 次の月, `openSidebar` 사이드바 열기 / Open sidebar / サイドバーを開く, `close` 닫기 / Close / 閉じる, `calendarNavigation` 달력 이동 / Calendar navigation / カレンダー移動, `calendarGrid` 월간 달력 / Monthly calendar / 月間カレンダー, `resizeStart` 시작일 조절 / Resize start / 開始日を調整, `resizeEnd` 종료일 조절 / Resize end / 終了日を調整 |

- 기반이 끝나면 옛 `shared/ui/*` 와 새 패키지가 함께 동작한다(전환용 CSS 2줄 덕분). 각 묶음은 자기 파일의 import 를 패키지로 바꾼다.
- 기반 검증: `bunx tsc --noEmit`, `bun test`(T-04 키 일치).

### 11-2. 병렬 묶음

| 묶음 | 고칠 파일 | 새 파일 | 내용 · 기대는 것 |
| --- | --- | --- | --- |
| A 셸 · 헤더 · 상태 | `widgets/calendar/calendar-widget.tsx`, `features/calendar/calendar-header.tsx`, `features/ai-chat/ai-chat-toggle.tsx`, `features/calendar/calendar-loading.tsx`, `features/calendar/calendar-error-boundary.tsx` | `shared/hooks/use-media-query.ts` | 1-2 · 1-3 · 1-5(자리) · 8. B 의 `CalendarSidebar` 계약(K-A1), D 의 `AiChatWidget` · `AiChatSheet` 계약(K-D1, K-D2)을 쓴다 |
| B 사이드바 · 그룹 · 내보내기 | `features/calendar/calendar-sidebar.tsx`, `features/calendar/calendar-export.tsx`, `features/calendar/caldav-profile-dialog.tsx` | `features/calendar/calendar-mini-month.tsx`, `features/calendar/calendar-group-row.tsx` | 2 전체. `GroupSwatch` · `ColorPicker`(기반) |
| C1 월 그리드 · 막대 · 메뉴 | `features/calendar/calendar-grid.tsx`, `features/calendar/calendar-cell.tsx`, `features/calendar/calendar-event.tsx`, `features/calendar/calendar-context-menu.tsx` | 없음 | 3 전체, 4-4. C2 의 다섯 오버레이 props 는 바꾸지 않는다(K-C2) |
| C2 일정 오버레이 | `features/calendar/calendar-event-form.tsx`, `features/calendar/calendar-event-detail.tsx`, `features/calendar/calendar-event-edit-popover.tsx`, `features/calendar/calendar-delete-dialog.tsx`, `features/calendar/calendar-day-drawer.tsx` | 없음 | 4-1 · 4-2 · 4-3 · 4-5. `PopoverAnchor` · `SwatchRadioItem` · `ColorPicker` · `GroupSwatch`(기반) |
| D AI | `widgets/ai-chat/ai-chat-widget.tsx`, `features/ai-chat/ai-chat-panel.tsx`, `features/ai-chat/ai-chat-input.tsx`, `features/ai-chat/ai-chat-message.tsx`, `features/ai-chat/ai-chat-model-select.tsx`, `features/ai-chat/ai-chat-provider-select.tsx`, `tests/features/ai-chat/ai-chat-panel.test.tsx`(T-01 이 깨질 때만) | `widgets/ai-chat/ai-chat-sheet.tsx` | 5 전체 |
| E 홈 · 소개 · 로그인 | `widgets/home/home-widget.tsx`, `widgets/about/about-widget.tsx`, `widgets/login/login-widget.tsx` | 없음 | 6 · 7. framer-motion import 제거(Q-6) |

- 겹침 점검: `features/calendar/calendar.tsx`, `app/(app)/calendar/page.tsx`, `shared/hooks/use-calendar.ts`, `shared/lib/calendar-utils.ts`, `shared/constant/calendar.ts`, `entities/*` 는 어느 묶음도 고치지 않는다. `features/ai-chat/ai-chat-toggle.tsx` 는 A 소유(헤더 셀 모양), D 는 고치지 않는다. `features/calendar/calendar-export.tsx` 는 B 소유이고 A 는 import 만 한다.
- 모델 배분 권고: C1(dnd · 포인터 순서 · 포털 이벤트가 얽혀 위험이 가장 큼)과 A(셸 높이 체인 · 미디어 쿼리 · 두 묶음 계약)는 opus, B · C2 · D · E 는 sonnet.

### 11-3. 묶음 사이 계약

| ID | 제공 → 사용 | 계약 |
| --- | --- | --- |
| K-A1 | B → A | `CalendarSidebar: FC<{ className?: string; children?: ReactNode }>`. 루트 `flex min-h-0 shrink-0 flex-col bg-sidebar text-sidebar-foreground` 만 갖고 폭 · 시작 끝 선은 갖지 않는다. A 가 데스크톱에 `hidden w-rail border-e border-sidebar-border md:flex`, Sheet 에 `min-h-0 w-full flex-1` 을 준다. `children` 은 구역 순서의 마지막(그룹 구역 다음)에 그린다 |
| K-A2 | B → A | `CalendarExport` props 그대로 `{ icsUrl?: string; caldavUrl?: string; caldavToken?: string; subscriptionName?: string; className?: string }`. 루트가 위 선 `border-t border-sidebar-border` 를 소유 |
| K-D1 | D → A | `AiChatWidget: FC<{ today: string; onClose: () => void; layout?: 'inline' \| 'sheet' }>`, 기본 `'inline'`. 인라인은 `aside` 가 폭 상태와 시작 쪽 손잡이를 갖고, 시트는 `h-full w-full` |
| K-D2 | D → A | `AiChatSheet: FC<{ open: boolean; onOpenChange: (open: boolean) => void; today: string }>`(`widgets/ai-chat/ai-chat-sheet.tsx`). A 는 `hasAi && !isAiInline` 일 때 항상 렌더하고 `open={isAiOpen}` 으로 제어 |
| K-D3 | D 내부(T-01) | `AiChatPanel` 의 기존 16개 props 이름 · 타입 그대로 + 선택 `layout?: 'inline' \| 'sheet'`. "모델 목록 갱신" 을 가진 요소는 상태마다 하나(5-2) |
| K-A3 | A 내부 | `AiChatToggle: FC<{ isOpen: boolean; onToggle: () => void }>` 그대로. 내부만 `Toggle size='bar'` |
| K-A4 | A → 사용자 | `useMediaQuery: (query: string) => boolean`(`useSyncExternalStore`, 서버 `false`) |
| K-C1 | C1 내부 | `CalendarEventContextMenu: FC<{ event: CalendarEvent; onEdit: (event: CalendarEvent, anchor: { x: number; y: number }) => void; onDelete: (id: string) => void; children: ReactElement }>`. `children` 은 막대 래퍼 div(`ContextMenuTrigger asChild`). 그리드는 `contextMenu` 상태(51행)를 지운다 |
| K-C2 | C2 → C1 | 다섯 오버레이 props 그대로: `CalendarEventForm { open; onOpenChange; defaultDate; editingEvent }`, `CalendarEventDetail { event; anchor: { x; y } \| null; onClose }`, `CalendarEventEditPopover { event; anchor; onClose }`, `CalendarDeleteDialog { open; onOpenChange; onConfirm }`, `CalendarDayDrawer { open; onOpenChange; date; events }`. 상세 · 편집 팝오버는 `PopoverContent onCloseAutoFocus={(e) => e.preventDefault()}` 를 두고, C1 은 두 `onClose` 에서 그리드 `ref.focus()` 를 부른다 |
| K-F1 | 기반 → B · C1 · C2 | `GroupSwatch`, `SwatchRadioItem`, `ColorPicker`, `PopoverAnchor` 시그니처는 11-1 F-4 ~ F-7. 그룹 색 클래스를 조합 · 변형하지 않고 저장 문자열을 그대로 `colorClass` 로 넘긴다(C-04) |
| K-F2 | 기반 → 모두 | 높이 계약: 주 헤더 · `h-sub-bar` 바는 높이 토큰과 아래 선을 같은 요소에 둔다(테두리 포함 40/44/40). 요일 줄 `h-8 md:h-sub-bar`, 사이드바 폭 `w-rail`. A 의 스켈레톤이 이 값을 그대로 따른다 |

### 11-4. 정리 (묶음 뒤, 한 담당)

- CM 4-4 의 게이트 검색 3개가 0건이면 `app/globals.css` 의 전환용 2줄을 지운다.
- 삭제(CM Q-13 확인 후): `shared/ui/{button,checkbox,context-menu,dialog,drawer,input,label,popover,scroll-area,separator}.tsx`(import 0건 확인), `features/calendar/calendar-empty.tsx`, `features/calendar/calendar-error.tsx`, `shared/constant/motion.ts`(E 이후 import 0건), `components.json`, `public/fonts/*.woff2`.
- 의존성 제거: `shadcn`, `tw-animate-css`, `vaul`, `framer-motion`(Q-6). `bun remove` 로.
- 금지 패턴 검색(CM 6절 마지막 블록). 예외로 셀 것: 그룹 색 리터럴(`shared/constant/color.ts`), Google 로고 hex, 그리드 · 막대 인라인 `left` 계산, 떠 있는 표면의 패키지 그림자.
- 검증: `bunx tsc --noEmit`, `bun test`(109 통과 기준, FI 17절), 380 · 768 · 1024 · 1280 · 1920 · 2560px x 라이트 · 다크 화면 확인(이중 선, `y = 84` 정합, 바 한 줄, 넘침, 드래그 · 리사이즈 · 우클릭 · 키 처리 회귀).

### 11-5. 순서

기반(F-1 → F-2 · F-3 → F-4 ~ F-11) → A · B · C1 · C2 · D · E 병렬 → 정리. A 는 B 와 D 의 계약 시그니처만 기대므로 같은 시간에 시작할 수 있고, 통합 뒤 `tsc` 로 계약을 확인한다.

---

## 12. 열린 질문

| ID | 질문 | 선택지 | 권고 |
| --- | --- | --- | --- |
| Q-1 | 일정 막대 · 복제본 · 미리보기의 그룹 색 표시(CM Q-2 를 대체) | A 채움 + 흰 글자 / B 옅은 면 15% + 시작 4px 줄 + 기본 글자색 / C 채움 + 색별 글자 | B. 모든 색 · 양 테마 글자 대비 12:1 이상(3-5 표), Sharpening 틴트 · 강조선 문법. 묶음 C1 시작 전에 정해야 한다 |
| Q-2 | AI 인라인 패널 문턱 | `lg`(1024) / `xl`(1280) | `lg`. 지금은 모든 폭에서 인라인이라 나란히 보기를 더 넓은 폭에서 유지하고 mail(1024)과 같다. 1024 에서 열이 52px 까지 좁아지는 것이 문제면 `xl` |
| Q-3 | 선택된 일정 막대 표시 | 표시함(signal 1px 안쪽 선) / 지금처럼 없음 | 표시함. 새 동작이 아니라 이미 있는 선택 상태(Delete 대상)를 보이는 것이고 O-08 의 "보이지 않는 선택 삭제" 위험을 줄인다 |
| Q-4 | 모바일 사이드바 Sheet 에 내보내기 | 넣지 않음 / 넣음 | 넣지 않음(A-1, CM Q-5 와 같음). 넣으면 `CalendarExport` 를 Sheet 의 `children` 으로 한 번 더 렌더하면 된다 |
| Q-5 | 한글 조합 중 Enter 가드(O-16) | AI 입력 · 그룹 이름 · 편집 제목 세 곳에 `isComposing` 검사 / 고치지 않음 | 세 곳 모두. 각각 다시 쓰는 파일 안의 한 줄이고 mail 도 넣었다 |
| Q-6 | framer-motion(CM Q-1) | 제거 / 150ms CSS 페이드로 축소 / `reducedMotion='user'` 로 유지 | 제거 |
| Q-7 | 주말 색(CM Q-3) | 토큰 `text-destructive` · `text-info` / 기본 팔레트 유지 / 색 없음 | 토큰 |
| Q-8 | 헤더 브랜드 칸 | 정적 `bcalendar` 칸(`md` 이상 256px) / 두지 않음 | 둔다. 사이드바와 수직선을 잇고 링크가 아니라 동작을 더하지 않는다 |
| Q-9 | 월 제목 크기 | `text-sm`(바 밀도) / `text-lg`(Typography h1) | `text-sm`. 44px 바 안이고 대화상자 · 시트 제목과 같은 위계 |
| Q-10 | 그리드 키 가드(CM Q-14, O-07) | 고침 / 보고만 | 고침(3-9). 오버레이가 포털이 되어도 React 이벤트가 그리드로 올라와 문제가 남는다 |
| Q-11 | 날짜 서랍 형태 | 모든 폭 아래 `Drawer`(`sm` 이상 가운데 `max-w-xl`) / 데스크톱은 더보기 버튼에 붙는 `Popover` | `Drawer` 유지. 지금 동작(F-074)과 같고 DM 4절 48행의 하단 시트 용도에 맞는다 |
| Q-12 | 영어 접근성 이름(CM Q-7) | 다시 쓰는 파일의 이름을 한국어로(새 키 8개, 11-1 F-11) / 보고만 | 한국어로. 헤더 · 그리드 · 손잡이 · 색 이름이 모두 이번에 다시 쓰는 파일이다 |
