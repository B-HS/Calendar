# bcalendar UI → Sharpening 컴포넌트 대응과 전역 연결 계획

조사일 2026-12-14. 조사 문서이고 코드는 고치지 않았다.

- 대상: `shared/ui/` 12개 파일, `shared/ui` 를 거치지 않고 직접 그린 UI(`features/` · `widgets/`), 전역 연결(`app/globals.css` · `app/layout.tsx` · `shared/ui/theme-provider.tsx`).
- 비교 기준: `@sharpening/shadcn` 0.1.0. 설치본 `node_modules/@sharpening/shadcn/components/*.tsx` 와 원본 `/Users/hyunseokbyun/development/sharpning/packages/shadcn/components/*.tsx` 는 `diff -rq` 결과 같다. 아래에서 `button.tsx:11` 처럼 경로 없이 적은 Sharpening 파일은 이 `components/` 폴더다.
- 결정 근거: `docs/acknowledge/2026-12-14-sharpening-redesign.md` A-1 ~ A-9. 기능 ID(F-*), 결함 ID(O-*)는 같은 폴더의 `feature-inventory.md` 를 따른다.
- 판정 말: **그대로 교체**(import 경로만), **고쳐서 교체**(사용처 수정 필요), **로컬 유지**(로컬 파일을 Sharpening 토큰 · 규칙으로 칠함), **로컬 보조 파일**(패키지에 없는 조각을 같은 `radix-ui` 위에 새로 만듦), **삭제**.
- 배치(헤더 높이, 사이드바 폭, 화면 구성)는 `layout-spec.md` 가 정한다. 이 문서는 무엇을 무엇으로 바꾸는지와 전역 연결만 다룬다.

## 0. 결론

- `shared/ui` 12개: 그대로 교체 6(`checkbox` · `input` · `label` · `scroll-area` · `separator` · `button`), 고쳐서 교체 3(`dialog` · `drawer` · `popover`), 로컬 유지 2(`color-picker` · `theme-provider`), 삭제 1(`context-menu`, 사용처 0).
- 로컬 보조 파일 1개: `shared/ui/popover-anchor.tsx`(mail 과 같은 파일, 포인터 좌표 앵커는 Radix `virtualRef` 로).
- 직접 그린 UI 중 패키지로 바꾸는 것: 그룹 · 일정 우클릭 메뉴(`ContextMenu`), 일정 상세 · 편집 팝오버(`Popover` + 앵커), 삭제 확인 2곳(`AlertDialog`), 폼의 `textarea` · `select` · 오류 문구(`Textarea` · `NativeSelect` · `Field`), AI 프로바이더 · 모델 선택(`DropdownMenu`), AI 말풍선(`Bubble` · `Spinner`), 로딩(`Skeleton`), 빈 · 오류 상태(`Empty`), 날짜 서랍 행(`Item`), 모바일 사이드바(`Sheet`).
- 로컬로 남기는 것: 월 그리드 · 일정 막대 · 미니 달력 · 그룹 표시 토글 · AI 패널 너비 손잡이 · AI 메시지 스크롤 영역 · 홈 · 소개 · 로그인 조립.
- `app/globals.css` 는 import 5줄이 최종이다(전환 중에만 2줄 더). Sharpening 테마는 `--color-*` 를 초기화하지 않아 그룹 색 클래스(`bg-red-500` 등)가 계속 생성된다(4-5).
- 교체가 끝나면 `shadcn` · `tw-animate-css` · `vaul` 과 `components.json` 을 지울 수 있다. `framer-motion` 은 제거를 권고한다(5절, 결정 필요).

## 1. `shared/ui` 파일별 대응

| 파일 | 패키지 import | 판정 | 사용처(파일 수) |
| --- | --- | --- | --- |
| button | `@sharpening/shadcn/components/button` (`Button`, `buttonVariants`) | 그대로 교체(사용처 일부 className 정리) | 18 |
| checkbox | `.../checkbox` (`Checkbox`) | 그대로 교체 | 1 |
| color-picker | 없음 | 로컬 유지(내부를 `RadioGroup` 으로, 2-4) | 3 |
| context-menu | `.../context-menu` | 삭제(사용처 0, O-13 ⑤). 패키지 것은 2-1 에서 새로 씀 | 0 |
| dialog | `.../dialog` | 고쳐서 교체(본문 패딩) | 4 |
| drawer | `.../drawer` · `.../sheet` | 고쳐서 교체(하단은 `Drawer`, 모바일 사이드바는 `Sheet`) | 2 |
| input | `.../input` (`Input`) | 그대로 교체(`aria-invalid` 로 오류 표시) | 4 |
| label | `.../label` (`Label`) | 그대로 교체 | 3 |
| popover | `.../popover` | 고쳐서 교체(AI 선택은 `DropdownMenu` 로 가며 사용처 0 → 상세 · 편집 팝오버에 새로 씀) | 2 |
| scroll-area | `.../scroll-area` (`ScrollArea`, `ScrollBar`) | 그대로 교체 | 1 |
| separator | `.../separator` (`Separator`) | 그대로 교체 | 2 |
| theme-provider | 없음 | 로컬 유지(`attribute` 만 변경, 4-3) | 1 |

### 1-1. button

- 패키지(`button.tsx:10-54`): variant `default` · `outline` · `secondary` · `ghost` · `destructive` · `signal` · `link`, size `xs` · `sm` · `default` · `lg` · `bar` · `bar-sm` · `bar-icon` · `icon` · `icon-xs` · `icon-sm` · `icon-lg`, `asChild`.
- Calendar 가 쓰는 값: variant `default`(생략) · `outline` · `ghost` · `destructive`, size `default` · `xs` · `sm` · `lg` · `icon-sm`, `asChild`. **패키지에 없는 값은 없다.**
- 달라지는 점
    - 아이콘: 버튼 안 svg 가 `size-` 클래스가 없으면 14px(`button.tsx:11` `[&_svg:not([class*="size-"])]:size-3.5`, `xs` · `icon-xs` 는 12px). `HugeiconsIcon` 의 `size={12}` · `size={16}` 은 svg 속성이라 CSS 에 진다. 크기를 바꾸려면 className 에 `size-*` 를 준다.
    - 글자: `xs` · `sm` 이 11px(`text-2xs`). disabled 투명도 50 → 40. 포커스는 링 없이 테두리 색만(`button.tsx:8`).
    - 로컬의 `aria-expanded:bg-muted`(`shared/ui/button.tsx:14,17`)가 없다. 팝오버를 연 동안 트리거가 강조되지 않는다.
    - `icon` · `icon-xs` · `icon-sm` 은 굵은 포인터에서 44px 터치 영역을 가진다(`button.tsx:7,32-34`).
- 사용처별 수정(나머지는 import 경로만 바꾼다)

| 위치 | 지금 | 바꿀 것 |
| --- | --- | --- |
| `features/calendar/calendar-sidebar.tsx:35,38` | `size='icon-sm' className='h-6 w-6'`, 아이콘 `size={12}` | `size='icon-xs'`, className · `size` prop 삭제. `aria-label` 이 없다(O-21) |
| `features/calendar/calendar-sidebar.tsx:194` | `size='icon-sm' className='h-5 w-5'` | `size='icon-xs'`(20px 토큰 없음). `size-7` 과 `h-5 w-5` 를 섞으면 tailwind-merge 가 둘 다 남길 수 있다 |
| `features/calendar/calendar-export.tsx:29,35` | `size='sm' className='w-full text-xs'` | `className='w-full'`(`text-xs` 를 두면 sm 이 12px 로 커짐) |
| `widgets/login/login-widget.tsx:40,46` | 안의 svg `className='h-4 w-4'`, 버튼 `justify-center gap-2` | svg 는 `size-4`(아니면 14px 로 덮임). `justify-center gap-2` 는 기본값과 거의 같아 삭제 가능 |
| `features/ai-chat/ai-chat-toggle.tsx:15-23` | `className={isOpen ? 'bg-muted text-foreground' : undefined}` | `className='aria-pressed:bg-muted'` 로 상태를 속성에 맡김(2-3) |
| `features/ai-chat/ai-chat-panel.tsx:101` | 새로고침 아이콘 `animate-spin` | 2-3 참고 |
| `features/calendar/calendar-header.tsx:27-31` | 인라인 svg 햄버거 | 그대로 동작(14px). hugeicons `Menu01Icon` 으로 바꾸면 A-6 과 맞는다(선택) |

- import 만 바꾸는 곳: `widgets/home/home-widget.tsx:30,57,60`, `widgets/about/about-widget.tsx:26,73`, `features/calendar/calendar-delete-dialog.tsx:25,28`, `calendar-sidebar.tsx:243,246,258,261`, `calendar-error-boundary.tsx:28`, `calendar-error.tsx:15`, `calendar-header.tsx:39,42,45`, `features/ai-chat/ai-chat-input.tsx:44,48`, `calendar-event-edit-popover.tsx:163,166`, `ai-chat-panel.tsx:91,95,104`, `ai-chat-model-select.tsx:30`, `ai-chat-provider-select.tsx:30`, `calendar-event-form.tsx:189,192`, `caldav-profile-dialog.tsx:172,175`. 이 중 일부는 2절에서 구조가 바뀐다.

### 1-2. checkbox

- 패키지 `Checkbox`(`checkbox.tsx:10-23`)는 Radix `Checkbox.Root` props 그대로다. 체크 lucide `Check`, 반선택 `Minus`, `data-[state=checked]` 형식.
- 로컬의 터치 영역 확장(`shared/ui/checkbox.tsx:15` `after:-inset-x-3 after:-inset-y-2`)이 없다.
- 사용처 `calendar-event-form.tsx:126`: `onCheckedChange={(v) => setIsAllDay(v === true)}` 그대로 동작. 감싼 `<label>`(125-128) 덕에 글자까지 눌린다. `<span className='text-sm'>`(127)는 다른 라벨과 맞춰 `text-xs` 로.

### 1-3. dialog

- 패키지 export(`dialog.tsx:10-77`): `Dialog`, `DialogTrigger`, `DialogClose`, `DialogContent`(`hasCloseButton`), `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogFooter`. 없는 것: `DialogPortal` · `DialogOverlay` · `showCloseButton`(Calendar 는 셋 다 쓰지 않는다).
- 달라지는 점
    - `DialogContent` 패딩이 0 이고 `flex-col max-w-md max-h-[calc(100dvh-2rem)]`(`dialog.tsx:36`). `DialogHeader` `border-b p-4`(닫기 버튼이 있으면 `pe-11`), `DialogFooter` `border-t bg-muted/35 p-3`. 본문은 사용처가 감싼다.
    - 닫기 버튼 `aria-label='닫기'`(`dialog.tsx:45`, 지금은 sr-only `Close`). Calendar 는 한국어 고정이라 문제없다(3절 15번).
    - 오버레이 `bg-black/55`(blur 없음), 가운데 정렬은 `m-auto`(translate 아님).
    - 닫으면 연 요소로 포커스가 돌아간다(`internal/use-opener-focus.ts:13-41`). Calendar 대화상자는 모두 Trigger 없이 `open` 으로 열리므로 이 차이가 실제로 생긴다.
- 사용처

| 위치 | 바꿀 것 |
| --- | --- |
| `calendar-event-form.tsx:90-195` | 본문 `grid gap-4 py-2`(95) → `grid min-h-0 gap-4 overflow-y-auto p-4`(낮은 화면 잘림 O-12 를 스크롤로 해소). `sm:max-w-md`(91)는 기본값이라 삭제. 필드는 2-4 |
| `caldav-profile-dialog.tsx:143-180` | 본문(148) → `grid gap-4 p-4`, `sm:max-w-md`(144) 삭제 |
| `calendar-sidebar.tsx:223-249` 그룹 폼 | 본문(228) → `grid gap-4 p-4`. `sm:max-w-sm`(224)를 두면 384px |
| `calendar-sidebar.tsx:251-266`, `calendar-delete-dialog.tsx:18-33` | `AlertDialog` 로(2-4) |

### 1-4. drawer

- 패키지 `Drawer`(`drawer.tsx:12-120`)는 vaul 이 아니라 Radix `Dialog` 에 손잡이 드래그(64px 넘게 끌면 닫힘, `drawer.tsx:10,31-61`)를 더한 것이다. 아래쪽 고정(`direction` 없음, 76행), 닫기 버튼 항상 표시(90-96행), `DrawerHeader` `ps-4 pe-11 pb-3 border-b`, `max-h-[85dvh]`, 포커스 복귀. `DrawerPortal` · `DrawerOverlay` 는 없다(미사용). 패키지 peer 에 vaul 은 없다(`node_modules/@sharpening/shadcn/package.json` `peerDependencies`).
- 사용처
    - `features/calendar/calendar-day-drawer.tsx:23-44`(더보기 서랍, F-074): 패키지 `Drawer` 그대로. 목록 · 빈 문구는 2절 11번.
    - `widgets/calendar/calendar-widget.tsx:116-120`(모바일 사이드바): `Sheet side='left'` 권고(7절 Q-5). 지금 `DrawerTitle` 이 없다. 패키지 `Sheet` 는 Radix `Dialog` 라 제목이 없으면 개발 콘솔에 오류를 낸다(vaul 도 Radix Dialog 기반이라 지금도 같을 것으로 추정, 미확인). `SheetTitle`(보이지 않게 하려면 `sr-only`)을 둔다. 구조는 패키지 `Sidebar` 의 모바일 시트(`sidebar.tsx:82-102`)를 그대로 옮긴다: `SheetContent side='left' hasCloseButton={false} className='w-72 bg-sidebar p-0 text-sidebar-foreground md:hidden'` + `SheetHeader className='h-sub-bar flex-row items-center justify-between border-b border-sidebar-border py-0 ps-3 pe-0'` + `SheetClose asChild` > `Button variant='ghost' size='bar-icon' aria-label='닫기' className='border-s border-sidebar-border'`.

### 1-5. input · label

- `Input`(`input.tsx:6-16`) · `Label`(`label.tsx:9-18`) API 동일. Input 은 포커스 테두리 색만 바뀌고 `aria-invalid` 면 테두리가 destructive, disabled 40. Label 은 `font-medium text-foreground gap-1.5` 가 붙고 `group-data-[disabled=true]` 처리가 없다.
- 오류 테두리: `className={cn(errors.x && 'border-destructive')}` 5곳(`calendar-event-form.tsx:104,142,161`, `calendar-event-edit-popover.tsx:103,141`) → `aria-invalid={Boolean(errors.x)}`.
- `Label className='text-xs'` 7곳(`calendar-event-edit-popover.tsx:94,108,120,127,133,146,159`)은 기본값이라 삭제. `caldav-profile-dialog.tsx:163,167` 의 `text-muted-foreground` 는 유지 가능(뒤 클래스가 이김).
- `caldav-profile-dialog.tsx:168` 토큰 입력의 `font-mono` 는 식별자라 허용(RULES 2절 고정폭 쓰임새).
- 나머지 Input 사용처(`calendar-sidebar.tsx:230`, `calendar-event-edit-popover.tsx:97,123,130,136`, `calendar-event-form.tsx:98,122,133,137,152,156`, `caldav-profile-dialog.tsx:151,155,164`)와 Label 사용처는 import 만. 폼은 `Field` 로 묶는다(2-4).

### 1-6. popover

- 패키지 export(`popover.tsx:9-35`): `Popover`, `PopoverTrigger`, `PopoverContent`. 없는 것: `PopoverAnchor` · `PopoverHeader` · `PopoverTitle` · `PopoverDescription`. 콘텐츠는 패딩 · gap 없음, `w-72`, `border shadow-lg`, `collisionPadding` 8, Portal.
- 지금 사용처 `ai-chat-model-select.tsx:28-46`, `ai-chat-provider-select.tsx:28-46` 는 `DropdownMenu` 로 바꾼다(2-3). 그 뒤 `Popover` 는 상세 · 편집 팝오버에 새로 쓰고, 앵커는 로컬 보조 파일로 만든다(2-2).

### 1-7. scroll-area · separator

- `ScrollArea`(`scroll-area.tsx:21-29`): 뷰포트 포커스 링 없음, 세로 막대 `w-1.5`, 루트 `relative overflow-hidden`. `calendar-sidebar.tsx:191` 은 import 만.
- `Separator`(`separator.tsx:9-20`): 세로일 때 `self-stretch` → `h-full`. `calendar-sidebar.tsx:190`, `calendar-export.tsx:24` 는 import 만. 내보내기 영역이 `border-t` 를 직접 가지면 `calendar-export.tsx:24` 의 `Separator` 는 필요 없다(RULES 4절 단일 경계, 배치 결정에 따름).

### 1-8. color-picker · context-menu · theme-provider

- `color-picker`: 패키지에 색 견본 선택이 없다. 파일은 남기고 내부를 패키지 `RadioGroup` 으로 바꾸는 것을 권고(2-4, 7절 Q-6). 사용처 `calendar-sidebar.tsx:239`, `calendar-event-edit-popover.tsx:160`, `calendar-event-form.tsx:185`.
- `context-menu`: import 0건. 지운다(삭제라 진행 전 확인).
- `theme-provider`: 4-3.

## 2. 직접 그린 UI 의 대응

| # | 항목 | 위치 | 판정 | 요점 |
| --- | --- | --- | --- | --- |
| 1 | 그룹 우클릭 메뉴(고정 배치 div) | `calendar-sidebar.tsx:84-140,148,182-185,206,221` | 패키지 `ContextMenu` | 2-1 |
| 2 | 일정 우클릭 메뉴 | `features/calendar/calendar-context-menu.tsx:15-89`, `calendar-grid.tsx:51,126-131,376-387` | 패키지 `ContextMenu` | 2-1 |
| 3 | 일정 상세(더블클릭 좌표) | `calendar-event-detail.tsx:16-75`, `calendar-grid.tsx:120-124,374` | `Popover` + 로컬 `popover-anchor` | 2-2 |
| 4 | 일정 편집 팝오버(우클릭 좌표) | `calendar-event-edit-popover.tsx:19-173`, `calendar-grid.tsx:379-395` | `Popover` + 로컬 `popover-anchor` | 2-2 |
| 5 | 삭제 확인 2곳 | `calendar-delete-dialog.tsx:17-34`, `calendar-sidebar.tsx:251-266` | 패키지 `AlertDialog` | 2-4 |
| 6 | 그룹 표시 토글 | `calendar-sidebar.tsx:200-216` | 로컬 유지 | 아래 6번 |
| 7 | 미니 달력 | `calendar-sidebar.tsx:24-71` | 로컬 유지 | 아래 7번 |
| 8 | 요일 줄 · 날짜 칸 | `calendar-grid.tsx:255-267`, `calendar-cell.tsx:36-62` | 로컬 유지 | 아래 8번 |
| 9 | 일정 막대 · 크기 손잡이 · 미리보기 · 드래그 복제본 | `calendar-event.tsx:60-158`, `calendar-grid.tsx:326-371` | 로컬 유지(dnd-kit) | 아래 9번 |
| 10 | `+N개 더보기` | `calendar-grid.tsx:306-323` | 패키지 `Button` | 아래 10번 |
| 11 | 날짜 서랍 행 · 빈 문구 | `calendar-day-drawer.tsx:28-41` | 패키지 `Item` · `Empty` | 아래 11번 |
| 12 | 폼 `textarea` · `select` · 오류 문구 | `calendar-event-form.tsx:106,111-117,144,163,170-180`, `calendar-event-edit-popover.tsx:105,111-117` | `Textarea` · `NativeSelect` · `Field` | 2-4 |
| 13 | 날짜 · 시간 입력 | `calendar-event-form.tsx:133,137,152,156`, `calendar-event-edit-popover.tsx:130,136` | 패키지 `Input type='date' / 'time'` 유지 | `DatePicker` 는 값이 `Date` 이고 시간이 없다(`date-picker.tsx:10-19,33-35`). 문자열 `YYYY-MM-DD` 계약과 시간 입력을 지키려면 네이티브 입력이 맞다 |
| 14 | AI 너비 손잡이 | `ai-chat-panel.tsx:54-67,76-83` | 로컬 유지 | 2-3 |
| 15 | AI 프로바이더 · 모델 선택 | `ai-chat-provider-select.tsx`, `ai-chat-model-select.tsx` | 패키지 `DropdownMenu`(라디오) | 2-3 |
| 16 | AI 새로고침 · 닫기 · 토글 | `ai-chat-panel.tsx:89-106`, `ai-chat-toggle.tsx:14-24` | 패키지 `Button` · `Spinner` | 2-3 |
| 17 | AI 말풍선 · 생각 중 표시 | `ai-chat-message.tsx:16-27` | 패키지 `Bubble` · `Spinner` | 2-3 |
| 18 | AI 메시지 목록 · 빈 문구 | `ai-chat-panel.tsx:69-72,109-115` | 목록 로컬 유지, 빈 문구 `Empty` | 2-3 |
| 19 | AI 입력창 | `ai-chat-input.tsx:32-53` | 패키지 `Textarea` + `Button` | 2-3 |
| 20 | 로딩 스켈레톤 | `calendar-loading.tsx:5-16`(`app/(app)/calendar/page.tsx:20`) | 패키지 `Skeleton` | 2-5 |
| 21 | 오류 경계 화면 | `calendar-error-boundary.tsx:23-32` | 패키지 `Empty` + `Button` | 2-5 |
| 22 | `CalendarEmpty` · `CalendarError` | `calendar-empty.tsx`, `calendar-error.tsx`(import 0건, O-13 ③) | 삭제 후보 | 남기면 `Empty` 로 |
| 23 | 로그인 | `widgets/login/login-widget.tsx:16-69` | 로컬 조립 | 2-5 |
| 24 | 홈 · 소개 내비 · 본문 · 카드 | `home-widget.tsx:21-90`, `about-widget.tsx:17-80` | 로컬 조립 + `Typography` | 2-5 |
| 25 | 캘린더 헤더 · 내보내기 묶음 | `calendar-header.tsx:24-50`, `calendar-export.tsx:23-41` | 패키지 `Button` 유지, 배치는 layout-spec | 제목 굵기 `font-semibold` 유지. 내보내기 제목(26행)은 `Typography variant='micro'` 값(`text-2xs font-medium uppercase tracking-[0.025em] text-muted-foreground`, `typography.tsx:18`) 후보 |

6번 그룹 표시 토글

- `Checkbox` 로 바꿀 수 없다. 체크 상태 색이 그룹 색이어야 하는데 `data-[state=checked]:` 에 `group.color` 를 붙이는 동적 클래스는 Tailwind 가 생성하지 못한다(소스에 문자열 그대로 있어야 함).
- 행 전체가 `role='checkbox'` 버튼인 지금 구조(202-207)를 유지하고 칠한다: 행 `flex h-7 w-full items-center gap-2 rounded-[var(--sp-radius-control)] px-2 text-xs leading-none hover:bg-muted/60 focus-visible:-outline-offset-1`(RULES 5절 메뉴 · 목록 행 `h-7`, 테두리 없는 요소는 전역 아웃라인), 견본 `size-4 rounded-[var(--sp-radius-control)]`, 꺼짐 `border border-input`, 체크 아이콘은 `size` prop 대신 `className='size-3'`.
- 이 버튼이 2-1 의 `ContextMenuTrigger asChild` 대상이 된다.

7번 미니 달력

- 패키지 `Calendar`(`calendar.tsx:61-196`)는 맞지 않는다: 월 이동이 내부 상태라(65-76행) 이전 · 다음이 앱의 월 이동(`goToPrevMonth`, F-038)과 이어지지 않고, 날짜가 눌리는 버튼(173-188행)이라 지금 없는 선택 기능이 생기며(O-26), 오늘 표시가 없고, 월 밖 날짜가 빈칸이며(167-169행), 제목이 `YYYY.MM` 고정이다(145-147행).
- 패키지 `Calendar` 의 값으로 칠한다: 이동 버튼 `Button variant='outline' size='icon-xs'` + `aria-label`(패키지는 24px 테두리 버튼, 142행), 제목 `text-xs font-semibold tabular-nums`, 요일 `py-1 text-3xs font-medium text-muted-foreground`(159행), 날짜 칸 `h-7 text-2xs font-medium tabular-nums`, 오늘 `rounded-[var(--sp-radius-control)] bg-primary text-primary-foreground`(`rounded-full` 금지, RULES 1절), 월 밖 `text-muted-foreground/40` 유지.

8번 요일 줄 · 날짜 칸

- 선 `border-r` · `border-b`(`calendar-grid.tsx:259`, `calendar-cell.tsx:43`) → `border-e` · `border-b`.
- 오늘 숫자 `rounded-full`(`calendar-cell.tsx:55`) → 컨트롤 반경.
- `bg-primary/10` · `bg-primary/5`(`calendar-cell.tsx:45-46`)는 neutral 에서 primary 가 흰색(다크) · 거의 검정(라이트)이라 회색 틴트가 된다. 의도를 살리려면 드롭 대상 `bg-selection`(signal 20%, `theme.css:37`), 선택 `bg-muted/60` 후보(배치 결정).
- 주말 색 `text-red-500` · `text-blue-500`(`calendar-grid.tsx:261-262`, `calendar-cell.tsx:47-48`)은 7절 Q-3.

9번 일정 막대 · 손잡이 · 미리보기 · 복제본

- dnd-kit 이 위치 · 크기를 인라인 스타일로 계산하므로 로컬 유지. 막대 색은 A-7(데이터)이라 `group.color` 를 그대로 붙인다(7절 Q-2).
- `rounded-l-xs` · `rounded-r-xs`(`calendar-event.tsx:71-72`) → `rounded-s-[var(--sp-radius-control)]` · `rounded-e-[var(--sp-radius-control)]`. Sharpening 에서 `rounded-xs` 는 1px 썸 반경이다(`theme.css:54`).
- 손잡이 막대 `w-0.5 rounded-full -translate-y-1/2`(`calendar-event.tsx:156`, `calendar-grid.tsx:347`) → `inset-y-0 my-auto h-3 w-px`(RULES 4절 1px · translate 금지).
- 드래그 복제본 `shadow-lg`(`calendar-grid.tsx:364`)는 RULES 4절 허용 목록 밖이다(7절 Q-9).

10번 더보기

- `Button variant='ghost' size='xs'` 로 바꿀 수 있다. `xs` 높이 24px 가 `EVENT_HEIGHT` 24(`shared/constant/calendar.ts:5`)와 같다. `className='pointer-events-auto absolute z-20 justify-start px-1.5 text-muted-foreground tabular-nums'`, 인라인 `top` · `left` · `width` 는 유지하고 `height` · `lineHeight` 는 삭제. `text-left`(309행)는 `justify-start` 가 대신한다.

11번 날짜 서랍

- 행(33-37행) → `Item title={event.title} leading={견본} trailing={그룹 이름}`(`item.tsx:4-28`). 행에 클릭 동작이 없으므로 `className='hover:bg-card'` 로 호버 배경을 끈다(가짜 컨트롤 방지, CHECKLIST 12). `Item` 의 `title` 은 문자열 필수이고 HTML `title` 속성 이름을 가린다.
- 목록은 `border-y border-border` 묶음 안에 두고 `last:border-b-0` 는 `Item` 이 이미 가진다. 빈 문구(40행) → `Empty title={locale.noEvents}`(`empty.tsx:13-31`).

### 2-1. 우클릭 메뉴 2개 → 패키지 `ContextMenu`

- 패키지(`context-menu.tsx:9-54`): `ContextMenu`, `ContextMenuTrigger`, `ContextMenuContent`(Portal, `min-w-44`, `collisionPadding` 8), `ContextMenuItem`(`h-7`, svg `size-3.5` 강제), `ContextMenuSeparator`, `ContextMenuLabel`(`text-2xs uppercase`). `Sub` · `Group` · `CheckboxItem` · `RadioItem` · `Shortcut` 과 `Item` 의 `variant` 는 없다. Calendar 메뉴는 하위 메뉴가 없어(그룹 목록을 같은 메뉴에 펼침) mail 의 `context-menu-sub.tsx` 는 필요 없다.
- 구조: 트리거마다 `ContextMenu` 루트를 둔다(mail `features/list/list-item.tsx:312` 과 같은 방식).
    - 그룹: `<ContextMenu><ContextMenuTrigger asChild>{그룹 행 버튼}</ContextMenuTrigger><ContextMenuContent>` 편집 · 삭제 `ContextMenuItem` `</ContextMenuContent></ContextMenu>`. `GroupContextMenu`(84-140), `contextMenu` 상태(148), `handleContextMenu`(182-185), 렌더(221)를 지운다.
    - 일정: 그리드의 막대 래퍼(`calendar-grid.tsx:286`)를 트리거로 감싼다. 내용은 `ContextMenuLabel`(그룹으로 이동) → 그룹마다 `ContextMenuItem`(견본 `size-2 rounded-none` + 이름, 현재 그룹은 `disabled`, 현재 표시 `✓` 글자(65행)는 `Tick02Icon` `className='ms-auto'`) → `ContextMenuSeparator` → 편집 · 삭제. `CalendarEventContextMenu` 는 이 내용만 그리는 컴포넌트로 줄인다.
    - 삭제 항목 색: `variant` 가 없으므로 `className='text-destructive focus:bg-destructive/10 focus:text-destructive'`(mail 매핑 2-11).
- 지울 것: 바깥 클릭 · Escape 리스너(`calendar-context-menu.tsx:19-37`, `calendar-sidebar.tsx:93-107`), 화면 끝 보정 `Math.min(...)`(`calendar-context-menu.tsx:49-50`, `calendar-sidebar.tsx:117-118`). Radix 와 `collisionPadding` 이 맡는다.
- 주의
    1. 지금 핸들러의 `e.preventDefault()`(`calendar-grid.tsx:127`, `calendar-sidebar.tsx:183`)를 지운다. Radix 트리거는 사용처 `onContextMenu` 를 먼저 부르고 `defaultPrevented` 면 열지 않는다(`node_modules/@radix-ui/primitive/dist/index.mjs:3-6`, `@radix-ui/react-context-menu/dist/index.mjs:96-100`). 일정 핸들러는 `selectEvent` · `stopPropagation` · 좌표 저장만 남긴다.
    2. 편집 팝오버 좌표: `ContextMenuItem` 의 `onSelect` 는 좌표를 주지 않는다. 트리거 `onContextMenu` 에서 `{ x: e.clientX, y: e.clientY }` 를 저장해 두고 편집에 넘긴다(지금 `calendar-context-menu.tsx:73` 이 넘기는 값과 같음).
    3. `asChild` 필수. 없으면 트리거가 `span` 으로 감싼다(`react-context-menu/dist/index.mjs:89-95`). 절대 배치 막대 · 행 레이아웃이 깨진다.
    4. 메뉴 항목에서 팝오버 · 대화상자를 열면 메뉴가 닫히며 트리거로 포커스를 돌려, 비모달 `Popover` 가 바깥 포커스로 바로 닫힐 수 있다. `ContextMenuContent onCloseAutoFocus={(e) => e.preventDefault()}`(mail `features/compose/recipient-input.tsx:190` 과 같은 처리). 화면 확인 필요.
    5. 터치: Radix 는 700ms 길게 누르기로 연다(`react-context-menu/dist/index.mjs:112`). 일정 막대는 dnd-kit `TouchSensor` 가 200ms · 5px(`shared/constant/calendar.ts:8-9`)에서 먼저 드래그를 시작하므로 길게 누르기 메뉴가 열리는지 미확인. 그룹 행은 열린다(O-20 이 일부 풀림).

### 2-2. 포인터 좌표 팝오버 2개 → `Popover` + 로컬 `popover-anchor.tsx`

- mail 이 푼 방식: `shared/ui/popover-anchor.tsx`(mail 1-6행)가 Radix `Popover.Anchor` 를 arrow `FC` 로 감싼다. 사용처는 요소 앵커뿐이다(mail `features/header/search-box.tsx:133`, `features/compose/recipient-input.tsx:143`). mail 에는 포인터 좌표에 띄우는 팝오버가 없다(`clientX` 검색 결과는 리사이즈 · 스와이프 · 에디터뿐).
- Calendar: 같은 파일을 만들고 Radix 의 `virtualRef` 를 넘긴다. `PopoverAnchor` props 가 Popper 앵커 props 를 포함하고(`@radix-ui/react-popover/dist/popover.d.ts:19-20`), Popper 앵커는 `virtualRef?: RefObject<Measurable | null>`(`getBoundingClientRect` 만 있으면 됨)를 받는다(`@radix-ui/react-popper/dist/popper.d.ts:24-25,48`). `virtualRef` 가 있으면 DOM 을 그리지 않고, 의존 배열 없는 effect 가 `current` 객체가 바뀔 때만 앵커를 갱신한다(`react-popper/dist/index.mjs:73-86`).

```tsx
'use client'

import { Popover as RadixPopover } from 'radix-ui'
import type { ComponentProps, FC } from 'react'

export const PopoverAnchor: FC<ComponentProps<typeof RadixPopover.Anchor>> = (props) => <RadixPopover.Anchor data-slot='popover-anchor' {...props} />
```

```tsx
const pointerAnchorRef = { current: { getBoundingClientRect: () => DOMRect.fromRect({ x: anchor.x, y: anchor.y, width: 0, height: 0 }) } }

<Popover open onOpenChange={(isOpen) => !isOpen && onClose()}>
    <PopoverAnchor virtualRef={pointerAnchorRef} />
    <PopoverContent side='bottom' align='start' sideOffset={8} className='w-64 tabular-nums'>
        ...
    </PopoverContent>
</Popover>
```

- 상세(`calendar-event-detail.tsx`): 지금 `top: anchor.y + 8`(59행)은 `sideOffset={8}` 로, 화면 끝 보정(58-59행)은 `collisionPadding` 으로 대신한다. 리스너(20-36행)를 지운다. 내용은 머리 `flex items-start gap-2 border-b border-border p-3`(견본 + 제목 `text-sm font-semibold`) + 본문 `flex flex-col gap-1 p-3 text-xs text-muted-foreground`(RULES 4절: 구분선이 있는 표면은 바깥 패딩 0).
- 편집(`calendar-event-edit-popover.tsx`): 같은 앵커, `className='w-72'`. 본문 `grid gap-3 p-3`, 저장 · 취소 줄(162-169행)은 `flex justify-end gap-2 border-t border-border bg-muted/35 p-3`(`DialogFooter` 와 같은 값, `dialog.tsx:74`). 리스너(41-55행) 삭제. 그룹 원 버튼(147-156행)은 접근성 이름이 없다(O-21). `ColorPicker` 와 같은 `RadioGroup` 견본 + `aria-label={g.name}` 권고.
- 동작 차이
    - 닫힘 조건: Radix 비모달 Popover 는 바깥 pointerdown · Escape · 바깥 포커스로 닫힌다. 지금(mousedown · Escape)에 포커스 이동이 더해진다.
    - 포커스: 열리면 첫 포커스 가능 요소로 간다(편집은 제목 입력, 지금 `autoFocus` 와 같음). Trigger 가 없어 닫히면 포커스가 `body` 로 간다. `onCloseAutoFocus` 에서 그리드(`calendar-grid.tsx:249-254`, `tabIndex={0}`)로 돌리는 것을 권고.
    - Portal 로 그리드 DOM 밖에 그려진다. React 합성 이벤트는 여전히 그리드 `onKeyDown` 까지 올라간다(7절 R-3).
    - `if (!event || !anchor) return null`(편집 20행, 상세 38행) 조건 렌더라 닫힘 애니메이션 없이 사라진다. 기능 차이는 없다.

### 2-3. AI 패널

- 너비 손잡이(76-83행): 패키지 `ResizableSplit`(`resizable.tsx:6-8,17,90-106`)은 두 패널 비율 20 ~ 80%, `lg` 미만 세로 쌓임, px 최소 · 최대 없음이라 맞지 않는다(지금은 `AI_PANEL_MIN_WIDTH` ~ `MAX_WIDTH` px, `widgets/ai-chat/ai-chat-widget.tsx:50`). 로컬 유지하고 구분선 값만 가져온다: `absolute inset-y-0 inset-s-0 w-px cursor-col-resize touch-none bg-border transition-colors outline-none after:absolute after:inset-y-0 after:-inset-x-1.5 hover:bg-ring focus-visible:bg-signal`. `w-1 -translate-x-1/2 hover:bg-primary/40` 를 대체하고(RULES 4절 1px · 가운데 translate 금지), 이 선이 경계를 소유하므로 `aside` 의 `border-l`(75행)은 지운다. 키보드 조절(`tabIndex` + 방향키)은 지금 없다(7절 Q-10).
- 프로바이더 · 모델 선택 → `DropdownMenu` + `DropdownMenuRadioGroup`(mail `features/ai-chat/ai-provider-menu.tsx:36-56`): 트리거 `DropdownMenuTrigger asChild` > `Button`(`aria-label={AI_LABEL.provider}` · `AI_LABEL.model` 유지, 화살표 아이콘 `className='size-3 text-muted-foreground'`), `DropdownMenuContent align='end'`, `DropdownMenuLabel`, `DropdownMenuRadioItem`. 선택 표시는 끝 쪽 체크(지금 42행)에서 시작 쪽 작은 사각(`dropdown-menu.tsx:83-87`)으로 바뀐다. 항목 `h-7`, 열기 · 닫기 · 포커스 복귀는 Radix 가 맡아 `isOpen` 상태(18-23행)가 필요 없다. 대안: `Select`(트리거 기본 `h-8 w-full`, `select.tsx:22`), `Combobox`(mail 모델 선택, 검색 입력이 새로 생김).
- 새로고침(89-103행): `Button` 유지. 갱신 중 아이콘을 `Spinner className='size-3.5'`(`spinner.tsx:9-11`)로 바꿀 수 있다. 이때 `label` 에 `AI_LABEL.refreshModels` 를 주지 않는다. `tests/features/ai-chat/ai-chat-panel.test.tsx:54-58` 의 `getByLabelText(AI_LABEL.refreshModels)` 가 두 요소를 찾아 실패한다. 라벨 버튼(91-93행) · 아이콘 버튼의 `aria-label` · `disabled` 는 테스트가 기대는 계약이라 그대로 둔다(같은 파일 36-58행).
- 토글(`ai-chat-toggle.tsx`): `Button variant='ghost' size='icon-sm' aria-pressed` 유지 + `className='aria-pressed:bg-muted'` 권고. 패키지 `Toggle`(`toggle.tsx:10-36`)은 켜짐이 `bg-foreground text-background` 반전이고 `sm` 이 정사각이 아니다(`h-7 px-2.5`).
- 말풍선(`ai-chat-message.tsx:16-27`) → `Bubble`(`bubble.tsx:8-21`). `Message`(`message.tsx:5-12`)는 `author` · `timestamp` 필수인데 메시지 타입에 시각이 없다(`entities/ai/types.ts:4`). mail 과 같은 값(`mail features/ai-chat/ai-chat-message-list.tsx:38-53`): 사용자 `roleVariant='user' className='ms-auto w-fit max-w-[85%] whitespace-pre-wrap wrap-anywhere'`(`bg-primary` 채움 → `bg-muted`), 응답 `roleVariant='assistant'`, 생각 중(24행) `Bubble className='flex w-fit items-center'` 안에 `Spinner className='size-3.5' label={AI_LABEL.thinking}`. `break-words`(20행)는 RULES 2절이 컴포넌트에 두지 말라는 클래스라 `wrap-anywhere` 로.
- 목록(109-115행): `MessageScroller`(`message-scroller.tsx:13-38`)는 자동 스크롤이 없고 최신 이동 버튼이 항상 보인다. 지금의 자동 스크롤(69-72행)을 지키고 새 버튼을 더하지 않으려면 로컬 유지: `flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3`(`space-y-2` 대신 패키지 스크롤러와 같은 `gap-3`, 26행). 빈 문구(111행) → `Empty title={AI_LABEL.empty}`, 표면색은 패널 깊이에 맞춰 className 으로(`Empty` 기본 `bg-card min-h-44`).
- 입력(`ai-chat-input.tsx:32-53`) → `Textarea` + `Button`, mail 배치(`mail features/ai-chat/ai-chat-input.tsx:43-69`): `form` `flex shrink-0 flex-col gap-2 border-t border-border p-3`, `Textarea className='field-sizing-content max-h-32 min-h-16 w-full resize-none'`, 아래 줄 `flex justify-end` 에 보내기 · 중지 버튼. 다줄 입력 옆에 버튼을 나란히 두지 않는다(RULES 5절 동일 행 높이). 한글 조합 중 Enter 처리(O-16)는 mail 처럼 `event.nativeEvent.isComposing` 검사로 막을 수 있다(mail 같은 파일 37행).

### 2-4. 폼 · 확인 대화상자

- 필드 묶음: `Field`(`flex flex-col gap-1.5`) + `FieldLabel` + 컨트롤 + `FieldError`(`field.tsx:19-50`). `FieldError` 는 내용이 없으면 `null`(41-43행)이라 `{errors.x && ...}` 조건이 필요 없고, `role='alert'` · `text-2xs` 다. `<div className='grid gap-2'>` · `grid gap-1.5`(`calendar-event-form.tsx:96,109,120,131,135,150,154,168,183`, `calendar-event-edit-popover.tsx:93,107,119,126,132,145,158`)를 `Field` 로.
- `textarea` 2곳(`calendar-event-form.tsx:111-117`, `calendar-event-edit-popover.tsx:111-117`) → `Textarea rows={2} className='min-h-16 resize-none'`(기본 `min-h-20`, `textarea.tsx:10`). 지금의 `shadow-xs` · `focus-visible:ring-1`(두 줄 포커스, RULES 4절)이 사라진다.
- `select`(`calendar-event-form.tsx:170-180`) → `NativeSelect id='event-group' value onChange` 안에 `<option>`(`native-select.tsx:7-16`: props 는 안쪽 `select` 로, className 은 바깥 `relative w-full` 래퍼로 간다). `NativeSelectOption` export 는 없다.
- 색 선택(`shared/ui/color-picker.tsx`) → 패키지 `RadioGroup` · `RadioGroupItem`(`radio-group.tsx:9-27`) 권고.
    - `<RadioGroup value={value ?? ''} onValueChange={handleValueChange} aria-label={label} className='flex flex-wrap gap-1.5'>`, 항목 `<RadioGroupItem value={color} aria-label={...} className={cn('size-6', color)} />`. 뒤에 붙인 `bg-*-500` 이 기본 `bg-transparent` 를 이긴다. 선택은 `border-primary` + 안쪽 점(`size-2 bg-primary`)으로 보여 색이 아닌 단서가 생긴다(RULES 3절).
    - `value` 가 `undefined`(색 미지정)일 때 `''` 를 넘겨 제어 상태를 유지한다. `onValueChange` 는 문자열을 주므로 `EVENT_COLORS` 로 좁히는 타입 가드가 필요하다(`as` 금지).
    - 동작 차이: Tab 한 번으로 묶음에 들어가고 방향키가 선택까지 바꾼다(Radix 라디오 동작). 지금은 견본마다 Tab 정지. `ring-2 ring-offset-2`(23행, RULES 4절 1px 위반 · 오프셋 색 고정)가 사라진다.
    - 접근성 이름이 영어 색 이름(22행, O-21)이다. 한국어 이름 상수를 둘지는 7절 Q-7.
- 삭제 확인 → `AlertDialog`(`alert-dialog.tsx:9-76`, DECISION-MATRIX 4절 "파괴적 작업 2차 확인"): `AlertDialogHeader` > `Title` · `Description`, `AlertDialogFooter` > `AlertDialogCancel`(`ghost sm`, 지금 `outline`) · `AlertDialogAction onClick={onConfirm}`(`destructive sm`). 바깥 클릭으로 닫히지 않고(Escape 는 닫힘) 처음 포커스가 취소 버튼이다. `Action` 이 스스로 닫아 `onOpenChange(false)` 가 한 번 더 불리지만 두 사용처 모두 같은 값을 넣어 무해하다(`calendar-grid.tsx:139-145`, `calendar-sidebar.tsx:175-180`).

### 2-5. 상태 · 로그인 · 홈 · 소개

- 로딩(`calendar-loading.tsx`): 칸 안 막대(11행) → `Skeleton className='h-3 w-6'`(`skeleton.tsx:6-8`, 스스로 pulse). 칸의 `animate-pulse bg-muted/20`(10행)은 지운다. 실제 화면과 구조가 다른 문제(O-18)는 layout-spec.
- 오류 경계(`calendar-error-boundary.tsx:26-31`) → `<Empty role='alert' title={...} action={<Button variant='outline' size='sm' ...>{locale.retry}</Button>} className='h-full' />`(mail `features/list/error-state.tsx` 와 같은 형태, mail 매핑 2-13). 클래스 컴포넌트 안에서도 그대로 쓸 수 있다. `Empty` 제목은 `<p>` 라 이 화면에는 제목 요소가 없다(PITFALLS A-12). 화면 전체를 대신하는 오류이므로 같은 클래스로 조립하고 제목을 `h2` 로 둘지 layout-spec 에서 정한다.
- 로그인(`login-widget.tsx`): mail 로그인(`mail app/[locale]/login/page.tsx:39-53`)처럼 `section` `w-full max-w-sm border border-border bg-card` + 머리 줄 `flex h-10 items-center border-b border-border px-4`(제목 `h1 text-sm font-semibold`) + 본문 `flex flex-col gap-3 p-4`. 버튼은 `variant='outline' size='lg' className='w-full'`. `text-2xl font-bold`(27행)는 RULES 2절 위반. Google 로고 hex(50-62행)는 상표색 예외(mail cleanup-notes 4-1 과 같은 판단).
- 홈 · 소개
    - 내비(`home-widget.tsx:21-35`, `about-widget.tsx:17-31`): `fixed ... bg-background/80 backdrop-blur-sm` → `sticky top-0 z-30 h-header-mobile md:h-header border-b border-border bg-sidebar` + `data-sticky-chrome='header'`(RULES 5절). `fixed` 를 버리면 `pt-14`(`about-widget.tsx:37`) 보정이 필요 없다.
    - 제목: `font-bold`(home 23 · 48, about 19 · 41 · 71) → `font-semibold`. 크기는 `Typography` `display`(`text-2xl sm:text-3xl font-semibold tracking-tight`) · `h2` 값(`typography.tsx:9-11`)이 기준이다. 지금 `text-4xl sm:text-6xl`(home 48)은 크게 줄어든다(layout-spec 결정).
    - 강조어 `text-primary`(home 51)는 neutral 에서 전경색과 같아져 강조가 사라진다(7절 Q-8).
    - 기능 카드(home 72-85, `rounded-xs border p-6`) → `grid gap-px border border-border bg-border sm:grid-cols-3` + 칸 `bg-card p-4`(DECISION-MATRIX 3절 고밀도 패널 묶음). 크기 클래스가 없는 `h3` · `p` 는 12px 가 된다(4-1).

## 3. 패키지의 빈 곳과 제약 (패키지를 고치지 않는 전제)

| # | 패키지 상태 | Calendar 영향 | 대안 |
| --- | --- | --- | --- |
| 1 | `PopoverAnchor` 없음(`popover.tsx`) | 좌표 팝오버 2개 | 로컬 `shared/ui/popover-anchor.tsx` + `virtualRef`(2-2) |
| 2 | `ContextMenuItem` · `DropdownMenuItem` 에 `variant` · `inset` 없음, `Sub` 계열 없음 | 삭제 항목 색 | className(2-1). 하위 메뉴는 쓰지 않음 |
| 3 | `ContextMenuTrigger` 가 기본으로 `span` 을 그림 | 막대 · 행 | 항상 `asChild` |
| 4 | `Drawer` 가 vaul 이 아니고 아래쪽 고정, 닫기 버튼 항상, `DrawerPortal` · `DrawerOverlay` 없음 | 모바일 사이드바(지금 아래 서랍) | 하단 목록은 `Drawer`, 사이드바는 `Sheet side='left'`(Q-5). vaul 은 지울 수 있음 |
| 5 | `Sidebar` 는 `aside hidden md:flex w-64` 고정, 머리 `h-sub-bar`(접기 버튼은 `onToggle` 이 있을 때만), 본문 `nav aria-label='주 메뉴'`, 꼬리 `h-sub-bar` 한 줄, 모바일 `Sheet` 가 같은 `children` 을 그림(`sidebar.tsx:22-105`) | Calendar 사이드바는 내비가 아니라 미니 달력 · 그룹 필터 · 내보내기(버튼 2개)이고 접기 기능이 없으며, 모바일에는 내보내기가 없다(O-06) | 로컬 `aside` 를 사이드바 값(`bg-sidebar text-sidebar-foreground border-e border-sidebar-border`, 머리 `h-sub-bar`)으로 칠하고, 모바일은 `Sheet` 를 직접 조립(1-4). `onToggle` 을 주면 접기 기능이 새로 생긴다(A-1) |
| 6 | `Calendar` 는 비제어 월 · 고정 형식 · 날짜 선택 버튼 | 미니 달력 | 로컬 유지(2절 7번) |
| 7 | `DatePicker` 값이 `Date`, 시간 없음, 문구 `'날짜 선택'` 고정 | 폼 날짜 · 시간 | 네이티브 `Input type='date' / 'time'` |
| 8 | `Message` 가 `author` · `timestamp` 필수 | AI 말풍선 | `Bubble` 만 씀 |
| 9 | `MessageScroller` 에 자동 스크롤 없음, 버튼 상시 | AI 목록 | 로컬 스크롤 영역 |
| 10 | `ResizableSplit` 이 2분할 % 전용 | AI 너비 손잡이 | 로컬 손잡이 + 구분선 값 |
| 11 | `Empty` 가 단일 컴포넌트(`title` 문자열 필수, 제목 `<p>`, `bg-card min-h-44`) | 빈 · 오류 표시 | className 으로 표면 · 높이 조정 |
| 12 | `Spinner` 기본 `label='불러오는 중'`, 기본 색 muted | AI 생각 중 · 새로고침 | `label` · `text-current` 를 필요한 곳에 |
| 13 | `Toaster` 가 `toastOptions` 를 자체 지정한 뒤 `{...props}` 를 펼침(`toast.tsx:10-35`) | 전역 토스트 | `toastOptions` 를 넘기지 않는다(넘기면 `classNames` 가 통째로 덮임). `richColors` 도 빼기(4-2) |
| 14 | `Checkbox` · `RadioGroupItem` 체크 색이 `primary` 고정 | 그룹 표시 토글 | 로컬 토글(2절 6번) |
| 15 | 한국어 고정 문구: Dialog · Sheet · Drawer `'닫기'`, Spinner `'불러오는 중'`, Calendar `'이전 달'` · 요일 · `'N년 M월 D일'`, DatePicker `'날짜 선택'`, Combobox `'항목 선택'` · `'검색...'` · `'일치하는 항목이 없습니다.'`, MessageScroller `'최신 메시지로 이동'`, Sidebar `'주 메뉴'` 등, ResizableSplit `'패널 크기 조절'` | Calendar 화면은 `ko` 고정(`calendar-widget.tsx:93`, `app/layout.tsx:64` `lang='ko'`) | 문제없음. `en` · `ja` 로케일 객체는 있으나 화면에서 쓰지 않는다(`shared/lib/i18n.ts:73,143`, O-22) |
| 16 | Radix Dialog 계열은 Title 이 없으면 개발 콘솔 오류, Description 이 없으면 경고 | 모바일 사이드바 서랍(지금도 제목 없음) | `SheetTitle` + `SheetDescription`(sr-only) 또는 `aria-describedby={undefined}` |
| 17 | `Button` 에 `aria-expanded` 강조 없음 | 메뉴 트리거 | 필요하면 `aria-expanded:bg-muted` className |

## 4. 전역 연결 계획

### 4-1. `app/globals.css` 최종 내용

```css
@import 'tailwindcss';
@import '@sharpening/shadcn/theme';
@import '@sharpening/css/reset';
@import '@sharpening/css/layout';
@import '@sharpening/css/components';
```

- 순서와 구성은 Sharpening 어댑터(`docs/adapters/nextjs-shadcn.md` 1절)와 mail 최종본(`mail app/globals.css:1-5`)과 같다. mail 의 typography 플러그인 · streamdown `@source` · `scrollbar-none` · `.prose` · `.tiptap-editor` 는 Calendar 에 쓰는 곳이 없어 넣지 않는다.
- 전환 중(옛 `shared/ui` 를 화면 묶음에서 바꾸는 동안)에만 아래 두 줄을 끝에 둔다. 마지막 정리에서 4-4 의 게이트가 0건이면 지운다(mail `foundation-theme.md` 2-1, `cleanup-notes.md` 2절과 같은 절차).

```css
@import 'tw-animate-css';
@import 'shadcn/tailwind.css';
```

- 지우는 것과 이유
    - `@custom-variant dark (&:is(.dark *))`(5행): 테마가 `.dark` · `[data-theme='dark']` · 속성 없는 `:root` 를 모두 잡는 변형을 정의한다(`theme.css:6`).
    - `@theme inline` 색 · 반경 매핑(7-48행), `:root` · `.dark` 색 변수(50-117행): 같은 이름을 테마가 `--sp-*` 로 정의한다(`theme.css:8-113`, `tokens.css:77-168`). 남기면 테마를 덮는다.
    - `--font-sans` · `--font-heading` 재정의(8-9행): A-5. 테마가 `--sp-font-sans` 로 정한다(`theme.css:50,53`).
    - `@layer base`(119-129행): 테마의 `@layer base`(`theme.css:115-126`)가 `border-border outline-ring/50`, `html, body` 의 배경 · 글자 · `font-sans antialiased` 를 이미 준다. 남는 차이는 전역 `tabular-nums` 하나다. `font-variant-numeric` 은 상속되므로 `features/calendar/calendar.tsx:62` 루트 div 와 포털로 그려지는 날짜 표면(상세 팝오버, 날짜 서랍)에 `tabular-nums` 를 주면 같은 효과다(RULES 2절은 숫자 요소에 주라고 함).
- 달라지는 기본값: `reset.css` 가 `body` 를 12px · 줄 높이 1.42 로 둔다(`reset.css:41-49`). 크기 클래스가 없는 글자(`home-widget.tsx:81` `h3`, `about-widget.tsx:60` `p` 등)는 지금(16px)보다 작아진다. `html` · `body` 스크롤바가 숨는다(`reset.css:16,48,51-54`, PITFALLS E-27). 홈 · 소개 · 로그인은 문서 스크롤이라 스크롤바가 보이지 않는다.
- `postcss.config.mjs`(`@tailwindcss/postcss`)는 그대로다.

### 4-2. `app/layout.tsx`

```tsx
import type { Metadata } from 'next'
import { Toaster } from '@sharpening/shadcn/components/toast'
import { TooltipProvider } from '@sharpening/shadcn/components/tooltip'
import { ThemeProvider } from '@/shared/ui/theme-provider'
import './globals.css'

const SITE_NAME = 'BCalendar'
const SITE_DESCRIPTION = 'CalDAV 기반 캘린더 애플리케이션'
const SITE_URL = 'https://calendar.gumyo.net'
const TOOLTIP_DELAY_MS = 200

export const metadata: Metadata = { /* 지금 12-41행 그대로 */ }

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode
}>) {
    return (
        <html lang='ko' data-scroll-behavior='smooth' data-palette='neutral' data-radius='micro' suppressHydrationWarning>
            <body>
                <ThemeProvider>
                    <TooltipProvider delayDuration={TOOLTIP_DELAY_MS}>{children}</TooltipProvider>
                    <Toaster />
                </ThemeProvider>
            </body>
        </html>
    )
}
```

- `html` 속성: `data-palette='neutral'` · `data-radius='micro'`(A-4). 속성이 없어도 `:root` 가 다크 토큰이고 라이트는 `[data-theme='light']` · `.light` 일 때 적용된다(`tokens.css:77-78,166-168`). `data-scroll-behavior='smooth'` 는 `reset.css:14` 의 `scroll-behavior: smooth` 때문에 Next 16 라우트 전환 경고를 막는 데 필요하다(RULES 5절). `lang='ko'` · `suppressHydrationWarning` 은 지금과 같다. 서버는 `class` · `data-theme` 을 넣지 않는다(mail `foundation-theme.md` 4절).
- 삭제: `next/font/local` import(4행)와 `mplus1Code` · `nanumGothic`(43-56행), `className={cn('antialiased', ...)}`(64행), 그로 인해 쓰이지 않는 `cn` import(2행). `antialiased` 는 테마가 준다(`theme.css:121`, `reset.css:11-12`). 글꼴은 `--sp-font-sans`(Pretendard 계열 목록, 번들하지 않음 → 시스템 글꼴로 보일 수 있음, `tokens.css:2-3`). `public/fonts/` 의 woff2 3개가 쓰이지 않게 된다(삭제 확인 필요).
- `metadata`(12-41행)는 그대로. `RootLayout` 의 `function` 선언은 기존 코드라 바꾸지 않는다.
- Toaster
    - 지금 `<Toaster richColors position='bottom-right' />`(`sonner`, 68행) → 패키지 `<Toaster />`. 위치 기본값이 `bottom-right` 라 같고, 닫기 버튼이 기본으로 생기며(`toast.tsx:10`), 종류별로 시작 쪽 4px 막대(성공 `success`, 오류 `destructive`)가 붙는다. 아이콘은 sonner 기본.
    - `richColors` 는 넘기지 않는다. sonner 가 주입하는 `[data-rich-colors=true][data-sonner-toast][data-type=success]{background:...}` 규칙(`node_modules/sonner/dist/index.mjs`)은 `data-styled` 로 제한되지 않은 레이어 밖 CSS 라 패키지의 `@layer utilities` 클래스(`bg-popover` 등)를 이긴다.
    - 토큰 클래스로 칠해지므로 다크 모드에서 토스트가 라이트로 보이던 문제(O-02)도 함께 풀린다.
    - `toast()` 호출부는 바꿀 것이 없다: `entities/calendar/query.ts:52,53,78,98,103,115,116,140,152,153,164,165,176,177`, `entities/ai/query.ts:35`, `widgets/ai-chat/ai-chat-widget.tsx:78`. 모두 `toast.success` · `toast.error(문자열)` 이고, 패키지 `Toaster` 가 같은 `sonner`(2.0.7, `@sharpening/shadcn` 아래 중복 사본 없음)를 감싼다.
- `TooltipProvider`: Calendar 는 지금 `Tooltip` 을 쓰지 않는다(0건). Provider 는 동작을 바꾸지 않으므로 두되, 툴팁을 새로 붙일지는 7절 Q-11. 지연 200ms 는 mail D-14 와 같다.

### 4-3. `shared/ui/theme-provider.tsx`

- 49행 `attribute='class'` → `attribute={['class', 'data-theme']}`. next-themes 0.4.6 타입이 배열을 받는다(`node_modules/next-themes/dist/index.d.ts:40-41`). `system` 은 `matchMedia` 로 풀린 `light` · `dark` 가 `data-theme` · `class` 둘 다에 들어간다(mail `foundation-theme.md` 4절에서 소스 확인).
- `defaultTheme='system' enableSystem disableTransitionOnChange` 와 `ThemeHotkey`(14-46행, `d` 키, 입력 중 무시)는 그대로(A-4).
- 위치: 옮기지 않는 것을 권고. 동작과 무관한 이동은 요청 범위 밖이고, 바뀌는 곳이 `app/layout.tsx:3` import 하나뿐이라 지금 자리로 충분하다. 옮긴다면 근거는 Calendar 의 다른 프로바이더가 `shared/lib/query-provider.tsx` 에 있고 mail 도 `shared/lib/theme-provider.tsx` 라는 점이다(7절 Q-12).

### 4-4. 지워지는 정의에 기대는 클래스

| 분류 | 사용처 | 처리 |
| --- | --- | --- |
| tw-animate-css(`animate-in` · `fade-in-0` · `zoom-in-95` · `slide-in-from-*` · `animate-out` 등) | `shared/ui/context-menu.tsx:45,105`, `dialog.tsx:32,54`, `drawer.tsx:29`, `popover.tsx:24`. 앱 코드 0건 | 옛 파일 교체로 0건. `animate-pulse`(`calendar-loading.tsx:10`) · `animate-spin`(`ai-chat-panel.tsx:101`)은 Tailwind 기본이라 남아도 된다 |
| `shadcn/tailwind.css` 변형(`data-open:` · `data-closed:` · `data-checked:` · `data-inset:` · `data-disabled:` · `data-horizontal:` · `data-vertical:`), `group-has-disabled/field` | `shared/ui/checkbox.tsx:15`, `context-menu.tsx:45,69,90,105,127,155,180`, `dialog.tsx:32,54`, `drawer.tsx:29`, `popover.tsx:24`, `scroll-area.tsx:29`, `separator.tsx:14`. 앱 코드 0건 | 옛 파일 교체로 0건. `no-scrollbar` · `scroll-fade` · `shimmer` 는 0건 |
| `rounded-xs`(지금 Tailwind 기본 2px, globals 가 xs 를 재정의하지 않음 → Sharpening 에서 1px 썸 반경, `theme.css:54`) | `calendar-sidebar.tsx:115,122,131,207,210`, `calendar-context-menu.tsx:47,57,71,80`, `calendar-event-detail.tsx:56,62`, `calendar-event-edit-popover.tsx:87,116`, `calendar-event-form.tsx:116,174`, `calendar-day-drawer.tsx:33,34`, `calendar-grid.tsx:309,333,364`, `calendar-loading.tsx:11`, `home-widget.tsx:80`, `calendar-event.tsx:71-72`(`rounded-l-xs` · `rounded-r-xs`) | 구조 표면 → `rounded-none`(대부분 패키지 표면으로 대체), 컨트롤 · 견본 · 막대 → `rounded-[var(--sp-radius-control)]`(막대 끝은 `rounded-s-` · `rounded-e-`) |
| `rounded-full`(RULES 1절 장식 금지) | `calendar-cell.tsx:55`, `calendar-sidebar.tsx:59`, `color-picker.tsx:23`, `calendar-event-edit-popover.tsx:152`, `calendar-context-menu.tsx:63`, `calendar-event.tsx:156`, `calendar-grid.tsx:347` | 오늘 표시 · 견본 → 컨트롤 반경, 점 → `rounded-none`(패키지 `Marker` 점 `size-1.5 rounded-none`, `marker.tsx:22`), 손잡이 막대 → 2절 9번 |
| `--radius` · `--radius-*` 계산 | `app/globals.css:41-47,74` 만 | 삭제. Sharpening 은 `--sp-radius` 만 정의(mail `foundation-theme.md` 2-2) |
| `ring-2 ring-offset-2 ring-foreground` | `color-picker.tsx:23`, `calendar-event-edit-popover.tsx:152` | `RadioGroup` 교체로 사라짐. 남기면 `ring-1 ring-offset-2 ring-offset-popover ring-foreground`(오프셋 색 기본값은 흰색이라 다크에서 흰 틈) |
| `shadow-*` | `shadow-lg`: `calendar-sidebar.tsx:115`, `calendar-context-menu.tsx:47`, `calendar-event-detail.tsx:56`, `calendar-event-edit-popover.tsx:87`(모두 패키지 표면으로 대체되어 사라짐), `calendar-grid.tsx:364`(Q-9). `shadow-xs`: `calendar-event-form.tsx:116,174`, `calendar-event-edit-popover.tsx:116`(교체로 사라짐) | Sharpening 은 `shadow-2xs` ~ `shadow` 를 `none` 으로 둔다(`tokens.css:67-70`) |
| 의미가 바뀌는 색 | `text-primary`(`home-widget.tsx:51`, Q-8), `bg-primary text-primary-foreground`(`calendar-cell.tsx:56`, `calendar-sidebar.tsx:61` 오늘 · `ai-chat-message.tsx:21` 사용자 말풍선), `bg-primary/10` · `bg-primary/5`(`calendar-cell.tsx:45-46`), `hover:bg-primary/40`(`ai-chat-panel.tsx:82`) | neutral 팔레트의 primary 는 흰색(다크) · 거의 검정(라이트)이다(`tokens.css:94`). 오늘 표시는 의도대로 반전 채움이 된다. 나머지는 2절 8번 · 2-3 |
| `hover:bg-accent` | `calendar-sidebar.tsx:122,207`, `calendar-context-menu.tsx:57,71`, `calendar-grid.tsx:309`, `ai-chat-model-select.tsx:40`, `ai-chat-provider-select.tsx:40` | 대부분 패키지 메뉴로 대체. 남는 곳은 패키지와 같은 `hover:bg-muted/60` |
| `backdrop-blur-sm` · `bg-background/80` | `home-widget.tsx:21`, `about-widget.tsx:17` | 불투명 `bg-sidebar` 헤더(2-5) |
| `font-bold` | `home-widget.tsx:23,48`, `about-widget.tsx:19,41,71`, `login-widget.tsx:27` | `font-semibold`(RULES 2절) |
| 물리 방향 | `border-r` · `border-l`(`calendar-cell.tsx:43`, `calendar-grid.tsx:259`, `calendar-loading.tsx:10`, `calendar-sidebar.tsx:188`, `ai-chat-panel.tsx:75`, `calendar-widget.tsx:118` `border-r-0`), `text-left`(`calendar-grid.tsx:309`), `ml-auto`(`calendar-context-menu.tsx:65`, `calendar-day-drawer.tsx:36`), `mr-1`(`calendar-event.tsx:94`), `left-0` · `right-0`(`calendar-event.tsx:148,156`, `calendar-grid.tsx:343,348`, `ai-chat-panel.tsx:82`) | `border-e` · `border-s`, `text-start`, `ms-auto`, `me-1`, `inset-s-0` · `inset-e-0`. 그리드 · 막대의 인라인 `left` 계산(`calendar-event.tsx:54-55`, `calendar-grid.tsx:312-313,336-337`)은 월 그리드 좌표라 예외로 둔다(mail 이 ProseMirror 좌표를 예외로 둔 것과 같은 판단) |

정리 단계 게이트(mail `setup-plan.md` 2-5 와 같은 검색, 0건이면 두 줄과 의존성을 지움):

```bash
git grep -nE "animate-in|animate-out|fade-in-0|fade-out-0|zoom-in-95|zoom-out-95|slide-in-from-|slide-out-to-" -- '*.ts' '*.tsx'
git grep -nE "data-(open|closed|checked|unchecked|selected|disabled|active|horizontal|vertical|inset):|no-scrollbar|scroll-fade|shimmer|accordion-(down|up)" -- '*.ts' '*.tsx'
git grep -nE "from 'vaul'|@/shared/ui/(button|checkbox|context-menu|dialog|drawer|input|label|popover|scroll-area|separator)'" -- '*.ts' '*.tsx'
```

### 4-5. Tailwind 기본 팔레트가 계속 생성되는지 (A-7)

- 생성된다. `packages/shadcn/theme.css` 의 `@theme inline`(8-113행)은 `--color-sidebar` 등 이름을 더할 뿐 `--color-*: initial` 같은 초기화가 없고, `@sharpening/css/tokens.css` 는 `@theme` 블록 없이 `:root` 변수만 둔다(`grep "@theme|initial"` 결과 0건). 그래서 Tailwind 기본 `--color-red-500` 등이 남는다.
- 실제 빌드 근거: Sharpening 연결 뒤에 만든 mail 빌드 CSS(`/Users/hyunseokbyun/development/mail/.next/static/chunks/19_a5665vf2x3.css`, `--sp-radius-control` 과 `animate-sp-overlay-in` 이 들어 있는 판)에 `.text-red-500{color:var(--color-red-500)}`, `.text-blue-500{color:var(--color-blue-500)}` 와 `--color-red-500` 값이 있다.
- 생성 조건: 클래스 문자열이 소스에 그대로 있어야 한다. 그룹 9색은 `shared/constant/color.ts:1-11`, `bg-slate-400` 은 `calendar-event.tsx:38` · `calendar-event-detail.tsx:41` · `calendar-day-drawer.tsx:34` · `calendar-grid.tsx:330,365`, `text-red-500` · `text-blue-500` 은 `calendar-grid.tsx:261-262` · `calendar-cell.tsx:47-48` 에 있다. 이 문자열을 지우거나 조합해 만들면 서버에 저장된 색이 칠해지지 않는다. `EVENT_COLORS` 상수는 지우지 않는다. 9색 밖의 값이 서버에 있으면 지금도 칠해지지 않는다(변화 없음).

## 5. 의존성

| 패키지 | 사용처 근거 | 처리 |
| --- | --- | --- |
| `shadcn` | `app/globals.css:3`(`shadcn/tailwind.css`)뿐. `components.json:2` 은 스키마 주소 | 게이트 통과 뒤 `bun remove` |
| `tw-animate-css` | `app/globals.css:2` 뿐 | 게이트 통과 뒤 제거 |
| `vaul` | `shared/ui/drawer.tsx:4` 뿐 | 옛 drawer 삭제 뒤 제거 |
| `components.json` | shadcn CLI 설정(`style: radix-lyra`, `aliases.ui: @/shared/ui`) | 패키지 방식이라 CLI 를 쓰지 않는다. mail 과 같이 삭제(`mail cleanup-notes.md` 1절) |
| `class-variance-authority` | 앱 import 는 `shared/ui/button.tsx:2` 뿐 → 교체 뒤 0건 | 남김. `@sharpening/shadcn` peer(`^0.7.1`) |
| `radix-ui` | 패키지 peer, 로컬 `popover-anchor`, Calendar 직접 사용 | 남김. 설치본은 1.8.4 한 벌이고 `@sharpening/shadcn` 아래 중복 사본이 없어 로컬 앵커와 같은 context 를 쓴다 |
| `lucide-react` | 패키지 peer(앱 코드는 쓰지 않음, A-6) | 남김 |
| `sonner` | `toast()` 16곳 + 패키지 `Toaster` peer | 남김 |
| `clsx` · `tailwind-merge` | `shared/lib/utils.ts:1-4` `cn`, 패키지 peer | 남김. 패키지 `cn` 과 구현이 같아(mail 매핑 5-2) 앱은 지금 `cn` 을 계속 쓴다 |
| `next-themes` · `@hugeicons/*` · `@dnd-kit/*` | 테마, 아이콘(A-6), 그리드 드래그 | 남김 |
| `@sharpening/css` · `scrollbar-toc` · `shadcn` | A-3 | 남김(`scrollbar-toc` 은 `shadcn` 의 필수 peer) |
| `framer-motion` | `widgets/home/home-widget.tsx:8`, `widgets/about/about-widget.tsx:7`, `widgets/login/login-widget.tsx:3`, 상수 `shared/constant/motion.ts:1-10`(이 세 파일만 씀) | 제거 권고(아래) |

framer-motion 판단

- 지금 모션: 0.5 ~ 0.8초 페이드업 · 지연 0.1 ~ 0.4초 · 자식 0.12초 간격(`shared/constant/motion.ts:1-10`, `home-widget.tsx:37-41,66-79`, `about-widget.tsx:33-49,53-58,65-70`, `login-widget.tsx:17-39`), 화면에 들어올 때 나타나는 `whileInView`.
- RULES 5절 모션 원칙: 120 ~ 180ms, 탄성 없는 감속 곡선, `prefers-reduced-motion: reduce` 에서 비활성(RULES 5절 75-77행, 토큰 `--sp-motion-*` 0.12 ~ 0.18s, `tokens.css:60-64`).
- 어긋나는 점: 시간이 3 ~ 5배 길다. framer-motion 의 `reducedMotion` 기본값이 `"never"` 라(`node_modules/framer-motion/dist/es/context/MotionConfigContext.mjs:10`) 동작 줄이기 설정을 무시하고, `reset.css:111-120` 의 줄이기 규칙은 CSS `animation` · `transition` 만 덮어 JS 모션에 닿지 않는다. `initial={{ opacity: 0 }}` 는 하이드레이션 전까지 서버 렌더 내용을 투명하게 둔다.
- 권고: **제거**. 등장 모션은 장식이라 A-1 의 기능이 아니다. 세 위젯을 정적 렌더로 바꾸고 `shared/constant/motion.ts` 와 의존성을 지운다. 대안: (축소) 첫 화면 제목 묶음에만 `animate-sp-fade-in`(150ms, 줄이기 설정에서 자동 비활성)을 준다. (유지) `MotionConfig reducedMotion='user'` 로 감싸고 시간을 0.18초 이하로 줄인다. 결정은 7절 Q-1.

## 6. 구현자용 빠른 참조

근거: RULES = `/Users/hyunseokbyun/development/sharpning/docs/ai/RULES.md`, 토큰 = `packages/css/tokens.css`, 테마 = `packages/shadcn/theme.css`.

- 표면 깊이(RULES 3절, mail `foundation-theme.md` 3절)
    - `bg-sidebar`: 가장 깊음. 주 헤더 · 사이드바.
    - `bg-background`: 바탕 · 틈 · 보조 바.
    - `bg-card`: 콘텐츠 면(행, 본문, 카드, `Empty`).
    - `bg-popover`: 떠 있는 표면(메뉴, 팝오버, 대화상자, 토스트).
    - 글자 `text-foreground` / `text-muted-foreground`. 상태색 `signal` · `destructive` · `warning` · `success` · `info` 는 의미가 있을 때만.
- 선(RULES 4절)
    - 모두 1px `border-border`(사이드바 안은 `border-sidebar-border`). 격자 틈은 `gap-px bg-border`.
    - 리사이저 `w-px bg-border hover:bg-ring focus-visible:bg-signal`.
    - 한 경계는 한 요소만 소유. 행 목록 `last:border-b-0`. 바 셀은 `border-0` + 한쪽 `border-s` · `border-e`.
    - 상태 강조선만 4px, 시작 쪽 `border-s-4`.
    - 논리 방향: `border-s/e`, `ps/pe`, `ms/me`, `inset-s/e`, `text-start/end`, `rounded-s/e-`.
- 반경(RULES 1절, `theme.css:54-60`)
    - 구조(Card, 패널, Dialog, Popover, 메뉴, Sheet, Drawer, Sidebar): `rounded-none`.
    - 컨트롤(Button, Input, Select, Checkbox, Badge, Toggle, Bubble, Toast, Tooltip, 견본, 일정 막대): `rounded-[var(--sp-radius-control)]`(micro 2px).
    - 썸: `rounded-[var(--sp-radius-thumb)]`(1px). `rounded-xs` 가 이 값이라 컨트롤에 쓰지 않는다.
    - 금지: `rounded-md` 이상, 장식용 `rounded-full`.
- 높이 · 폭(RULES 5절, `theme.css:104-112`)
    - 주 헤더 `h-header-mobile md:h-header`(40/44px). 보조 바 · 사이드바 머리 `h-sub-bar`(40px).
    - 바 안 셀 `h-full`(Button `bar` · `bar-sm` · `bar-icon` = `w-10`).
    - 표준 컨트롤 32px(`h-8`: Button default · Input · SelectTrigger · NativeSelect · InputGroup), `sm` 28px, `xs` 24px, `lg` 36px.
    - 아이콘 버튼 `icon` 32 · `icon-sm` 28 · `icon-xs` 24 · `icon-lg` 36. 같은 행 컨트롤 높이를 맞춘다.
    - 메뉴 · 목록 행 `h-7 items-center leading-none`. 사이드바 항목 `h-9`(`SidebarNavItem`).
    - 폭 `w-rail` 256, `w-rail-icon` 48, `w-context-panel` 320.
- 글자(RULES 2절, `typography.tsx:6-26`)
    - 크기: `text-3xs` 9px(요일 머리 · 단축키 등 보조 표식만), `text-2xs` 11px, `text-xs` 12px(본문 기본), `text-sm` 14px.
    - 굵기: `font-normal` · `font-medium` · `font-semibold` 만.
    - 대화상자 · 카드 제목 `text-sm font-semibold`. 화면 제목 `text-lg font-semibold tracking-tight`(Typography `h1`). 큰 제목 `text-2xl sm:text-3xl font-semibold tracking-tight`(`display`). 묶음 라벨 `text-2xs font-medium uppercase tracking-[0.025em] text-muted-foreground`(`micro`).
    - 숫자 `tabular-nums`, 값이 0 이면 `text-muted-foreground`. `font-mono` 는 코드 · 식별자(토큰) · 단축키 · 시각과 날짜 · 수량에만.
    - 한 줄 행은 `leading-none` 또는 높이 토큰. 말줄임 글자에는 `leading-normal`(PITFALLS P-04).
- 포커스(RULES 4절, `reset.css:66-69`)
    - 네 변 테두리 컨트롤: `outline-none focus-visible:border-ring`. 체크 · 오류 상태 컨트롤에는 `data-[state=checked]:focus-visible:border-ring` · `aria-invalid:focus-visible:border-ring` 도.
    - 바 셀: `outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring`.
    - 테두리 없는 요소: 전역 1px 아웃라인. 잘리는 패널 안이면 `focus-visible:-outline-offset-1`.
    - 금지: 테두리 컨트롤에 `focus-visible:ring-1` 추가(2줄), `hover:border-foreground`.
- 호버 · 비활성: 호버 `hover:bg-muted/60`, 메뉴 행 `focus:bg-muted`. 비활성 `disabled:opacity-40` · `data-[disabled]:opacity-40`(PITFALLS ST-01).
- 그림자 허용 목록(RULES 4절 37-40행)
    - `shadow-xl`: Dialog · AlertDialog · Sheet. `shadow-2xl`: Drawer.
    - `shadow-lg`: Popover · DropdownMenu · ContextMenu · Select 콘텐츠.
    - `shadow-md`: Tooltip, MessageScroller · GoToTop 버튼.
    - 나머지는 그림자 없음(`shadow-2xs` ~ `shadow` 는 토큰이 `none`).
- 모션(RULES 5절 75-77행, `theme.css:77-94`): `animate-sp-overlay-in/out`, `animate-sp-fade-in/out`, `animate-sp-sheet-in/out-{left,right,top,bottom}`, `ease-standard` · `ease-exit`, `duration-150`. 120 ~ 180ms.
- 아이콘(A-6): hugeicons. 크기는 `size` prop 대신 className. 버튼 · 메뉴 `size-3.5`, `xs` · 배지 `size-3`, 사이드바 · 토스트 `size-4`, `Empty` 아이콘 `size-6`. 메뉴 · 툴팁 안 svg 는 `size-3.5` 로 강제된다.
- 터치(RULES 7절 108행): 28px 이하 아이콘 버튼은 `relative` + `pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-(--sp-dim-touch-min) pointer-coarse:after:-translate-1/2`(`internal/touch-target.ts:5-6`). 패키지 `icon*` 버튼은 이미 가진다.
- 상태 순서(RULES 7절 107행): 로딩 `Skeleton`(같은 구조) → 오류 `role='alert'` + 재시도 → 빈 `Empty` + 동작 하나 → 결과.
- 금지 패턴 검색(`distribution/skills/sharpening-ui-review/SKILL.md` 3절 44-62행). 결과는 후보이고 예외(떠 있는 표면 그림자, 사용처가 쪽을 고르는 API, 그리드 좌표, A-7 그룹 색, 상표색)를 확인한 뒤 위반으로 센다.

```bash
P='<패턴>'; grep -rnE --exclude-dir=node_modules --include='*.tsx' --include='*.ts' --include='*.css' "$P" app widgets features entities shared
```

```text
rounded-(md|lg|xl|2xl|3xl|full)
font-(bold|extrabold|black)|font-\[(7|8|9)00\]|(font-weight|fontWeight):[[:space:]]*.?(700|800|900|bold)
shadow(-(2xs|xs|sm|md|lg|xl|2xl))?([^-a-z0-9]|$)|shadow-(inner|\[|\()|boxShadow
#[0-9a-fA-F]{3,8}([^-0-9a-zA-Z_]|$)|(rgba?|hsla?|oklch)\(
hover:border-foreground|focus-visible:ring-
(^|[^a-z])([mp][lr]|left|right)-([0-9]|auto|px|\[)|border-[lr]([^a-z]|$)|text-(left|right)([^a-z]|$)|(margin|padding|border)-(left|right)|(margin|padding)(Left|Right)
scroll-mt-|translate-[xy]-1/2
rounded-([lr]-)?xs|backdrop-blur|(bg|text|border|ring)-(red|orange|amber|yellow|green|emerald|blue|indigo|purple|pink|slate|white|black)
```

마지막 줄은 Calendar 용 추가 검색이다(1px 썸 반경 오용, mail 정리에서 0건으로 만든 blur · 기본 팔레트).

## 7. 위험과 열린 질문

### 7-1. 결정이 필요한 것

| # | 질문 | 선택지 | 권고 |
| --- | --- | --- | --- |
| Q-1 | framer-motion | 제거 / 축소(`animate-sp-fade-in` 150ms) / 유지(`MotionConfig reducedMotion='user'` + 0.18초 이하) | 제거(5절) |
| Q-2 | 일정 막대 · 견본의 그룹 색 표시 방식(A-7) | 지금처럼 그룹 색 채움 + `text-white` / 카드 면 + 시작 쪽 4px 그룹 색 막대(9색을 `border-s-*` 리터럴로 짝지은 상수 필요) / 채움 유지 + 밝은 색만 어두운 글자 | 지금 방식 유지. 데이터 색이 막대 자체라 바꾸면 화면 해석이 달라진다. 흰 글자 대비(O-25)는 화면 확인 뒤 다시 본다 |
| Q-3 | 주말 색 `text-red-500` · `text-blue-500` | 유지(달력 관례) / 토큰 `text-destructive` · `text-info` / 색 없음 | 토큰. mail 정리에서 기본 팔레트를 0건으로 만든 기준과 맞춘다. `destructive` 의 뜻이 '위험' 이라 어색한 점은 남는다 |
| Q-4 | 삭제 확인을 `AlertDialog` 로 | 바꿈(바깥 클릭으로 안 닫힘, 취소 `ghost`) / `Dialog` 유지 | 바꿈(DECISION-MATRIX 4절) |
| Q-5 | 모바일 사이드바 | 아래 `Drawer` 유지 / 왼쪽 `Sheet` | `Sheet side='left'`(DECISION-MATRIX 4절 "모바일 내비게이션: Sheet", mail D-5, 패키지 `Sidebar` 모바일 구조). 내보내기가 모바일에 없는 것(O-06)은 그대로 둔다(A-1) |
| Q-6 | 색 선택 | 패키지 `RadioGroup` / 지금 버튼 구조를 칠하기만 | `RadioGroup`(2-4). Tab 동작이 표준 라디오로 바뀐다 |
| Q-7 | 영어 접근성 이름(색 이름 · 헤더 · 크기 손잡이, O-21) | 이번에 한국어로 / 보고만 | 다시 만드는 파일(색 선택, 손잡이)만 한국어로. 나머지는 보고만 |
| Q-8 | 홈 강조어 `text-primary` | `text-signal` 한 곳 / 강조 없음 | `text-signal`. 마케팅 첫 화면의 유일한 강조라 의미 있는 쓰임으로 본다 |
| Q-9 | 드래그 복제본 `shadow-lg` | 삭제 / 유지(떠 있는 표면으로 간주) | 삭제. RULES 4절 목록이 정본이고 색 채움만으로 구분된다 |
| Q-10 | AI 너비 손잡이 키보드 조절 | 추가(`tabIndex` + 방향키, `aria-valuenow`) / 지금처럼 포인터 전용 | 보고만(A-1, 새 동작). 패키지 `ResizableSplit` 은 키보드를 지원하므로 일관성을 원하면 추가 |
| Q-11 | 툴팁 | Provider 만 / 아이콘 전용 버튼에 툴팁 추가 | Provider 만(A-1). 아이콘 버튼은 `aria-label` 을 유지 |
| Q-12 | `theme-provider.tsx` 위치 | 그대로 / `shared/lib/` 로 이동 | 그대로(4-3) |
| Q-13 | 삭제 대상 | `shared/ui/context-menu.tsx`, `CalendarEmpty` · `CalendarError`, `components.json`, `public/fonts/*.woff2` 3개, 교체 뒤 옛 `shared/ui` 9개 | 모두 삭제 권고. 되돌리기 어려운 작업이라 진행 전 확인 |
| Q-14 | 그리드 키 처리 가로채기(O-07) | 이번에 고침 / 보고만 | 고침. 오버레이를 Radix 로 옮겨도 React 합성 이벤트가 포털을 넘어 그리드 `onKeyDown` 까지 올라가 같은 문제가 남는다(R-3). 최소 수정: `calendar-grid.tsx:83` 맨 앞에서 `if (!(e.target instanceof Node) || !e.currentTarget.contains(e.target)) return`(포털은 DOM 자손이 아님) + 입력 요소 무시 |

### 7-2. 위험

- R-1 우클릭 메뉴 이전: 남은 `preventDefault` 가 메뉴를 막고, `asChild` 를 빠뜨리면 레이아웃이 깨지며, 항목에서 연 팝오버가 포커스 복귀로 닫힐 수 있다(2-1 주의 1 · 3 · 4).
- R-2 터치에서 dnd-kit(200ms)와 Radix 길게 누르기(700ms)가 겹친다. 일정 막대의 길게 누르기 메뉴 동작은 기기 확인 전까지 모른다.
- R-3 React 포털 이벤트 전파: 상세 · 편집 팝오버와 대화상자 안의 Backspace · 방향키 · Enter 가 그리드 키 처리로 올라간다. 편집 팝오버는 지금 DOM 자손이라 `contains` 로도 못 거르지만, 이전 뒤에는 포털이 되어 Q-14 의 한 줄로 막을 수 있다.
- R-4 `Dialog` · `AlertDialog` 콘텐츠 패딩 0: 본문을 감싸지 않으면 입력이 테두리에 붙는다(1-3, 4곳).
- R-5 의미가 바뀌는 클래스: `rounded-xs`(2px → 1px), `text-primary` · `bg-primary/*`, 기본 글자 12px, 문서 스크롤바 숨김(4-1, 4-4).
- R-6 아이콘이 버튼 · 메뉴 안에서 14px 로 줄고 `size` prop 이 무시된다. lucide(선 2) 와 hugeicons(선 1.5) 굵기가 섞인다(mail 매핑 5-1).
- R-7 `Toaster` 에 `richColors` · `toastOptions` 를 넘기면 패키지 스타일이 깨진다(4-2).
- R-8 테스트: `tests/features/ai-chat/ai-chat-panel.test.tsx` 는 새로고침 버튼의 접근성 이름 · 문구 · `disabled` 에 기댄다. 같은 이름을 `Spinner label` 에 주면 실패한다. 패키지 dist 를 `bun test` + happy-dom 에서 불러오는 것은 mail 에서 확인됐다(`mail cleanup-notes.md` 6절, 830 통과).
- R-9 모바일 서랍 · 시트에 제목이 없으면 Radix 개발 콘솔 오류(3절 16번). 지금 사이드바 서랍(`calendar-widget.tsx:116-120`)에도 제목이 없다.
- R-10 `PopoverAnchor` 앵커 객체를 렌더마다 새로 만들면 Popper 가 매번 다시 잰다(같은 좌표라 결과는 같음). React Compiler 가 좌표를 의존값으로 메모하므로 문제는 작다.

### 7-3. 확인하지 못한 것

- 개발 서버 · 브라우저를 실행하지 않았다. 오버레이 열림 · 닫힘 애니메이션, 포커스 복귀, 380 ~ 2560px 화면은 구현 뒤 확인한다.
- Calendar 에서 빌드하지 않았다. 기본 팔레트 생성은 mail 빌드 산출물과 테마 소스로 판단했다(4-5).
- ContextMenu 항목 → Popover · AlertDialog 를 열 때의 포커스 경쟁과 `onCloseAutoFocus` 처방의 효과.
- 일정 막대 길게 누르기(터치)에서 dnd-kit 과 Radix 의 우선순위.
- Radix `RadioGroup` 에 `value=''` 를 줄 때 선택 없음이 정상 표시되는지(코드상 일치 항목이 없을 뿐).
- `tailwind-merge` 기본 설정이 Sharpening 토큰 클래스(`h-sub-bar` 등)를 같은 그룹으로 인식하는지(mail 매핑 5-2 와 같은 미확인).
- 흰 글자가 밝은 그룹 색(`bg-amber-500` 등) 위에서 4.5:1 을 넘는지(O-25).
