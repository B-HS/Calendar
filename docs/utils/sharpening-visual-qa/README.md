# Calendar 시각 QA 하네스

Sharpening 으로 재디자인한 Calendar(bcalendar)를 모의 API + Next 개발 서버 + Playwright(헤드리스 Chromium)로 실제로 그려 재는 도구다. 구조와 안전 규칙은 mail 의 `docs/utils/sharpening-visual-qa` 를 따랐고 화면 · API 는 Calendar 에 맞게 새로 썼다. 2026-12-15 화면 확인과 후속 작업 재측정에 쓴 것을 스크래치 폴더에서 옮겨 보관한다. 결과 기록은 [docs/quality-assurance/2026-12-15-sharpening-redesign.md](../../quality-assurance/2026-12-15-sharpening-redesign.md) 에 있다.

- 저장소 안에서 실행하지 않는다. 저장소 밖 작업 폴더로 복사해 쓴다(아래 "준비"). 저장소의 `package.json` · `bun.lock` 은 건드리지 않는다.
- `mock-api.ts` 는 저장소 `tsconfig.json` 이 `**/*.ts` 를 타입체크 대상으로 잡기 때문에 `.txt` 를 붙여 보관했다.
- 측정 스크립트는 실행한 판 그대로다. 저장소 eslint 는 `docs/**` 를 보지 않는다(`eslint.config.mjs`).
- 결과 파일(`*-lines.txt`, `*.json`, 로그), `shots/`, `node_modules/`, pid 파일은 보관하지 않았다.

## 현재 상태

- 2026-12-15 처음으로 실제 화면에서 돌렸다. 포트 3987(개발 서버) · 3988(모의 API). 3977 · 3978 은 다른 세션(Storage 저장소)이 쓰므로 건드리지 않는다.
- `node smoke.mjs`(폭 380 · 1280, 테마 dark · light, login · home · about · calendar · calendar-ai) 20장면 모두 콘솔 오류 · 페이지 오류 · 하이드레이션 경고 · 실패 요청 0, 문서 가로 넘침 0. `/calendar` 는 일정 막대 24 · 그룹 행 12 · 더보기 버튼 2.
- `node selfcheck.mjs` 로 `lib.mjs` 선택자와 도우미를 실제 DOM 에 대조한다(6묶음 45줄 모두 PASS).
- 개발 서버 첫 이동 때 Next 가 `Route ... is rendering with server caches disabled` 경고를 낸다. 앱 문제가 아니라 개발 모드 안내라 `IGNORED_CONSOLE` 에서 걸러낸다.
- `next dev` 가 저장소 루트에 `AGENTS.md`(미추적)를 만든다. 커밋하지 않는다.
- 2026-12-15 후속 결정(D-42 ~ D-47) 반영: AI 인라인 기준 1280(`AI_INLINE_MIN_WIDTH`), 모든 막대 조각의 제목, 조회 실패 화면(`app/(app)/calendar/error.tsx`), 한국어 폼 검증 문구, AI 답변 마크다운, 모바일 사이드바 Sheet 의 내보내기를 검사에 넣었다(아래 '후속 검사').

## 전제와 안전 규칙

- 포트: 개발 서버 `3987`, 모의 API `3988`, 둘 다 `localhost` 에만 붙는다. 시작 스크립트는 포트가 점유돼 있으면 아무것도 끝내지 않고 실패한다.
- 개발 서버의 API 주소는 명령 줄 환경 변수로만 준다(`API_URL`, `NEXT_PUBLIC_API_URL`). `.env` 계열 파일은 읽지도 쓰지도 않는다.
- 브라우저 컨텍스트(`openContext`)는 `localhost` 밖 요청을 전부 끊고 `context.qa.blocked` 에 기록한다. 서비스 워커는 막는다. 개발 전용 표시(`nextjs-portal` 등)는 CSS 로 숨긴다. 사용자의 Chrome 은 쓰지 않는다.
- `next dev` 는 저장소 루트에 `AGENTS.md` 를 만들 수 있고 `next-env.d.ts` 를 다시 쓴다. 끝난 뒤 `git status` 로 확인한다.
- `next dev` 와 `next build` 를 같은 저장소에서 동시에 돌리지 않는다. 빌드 전에 `sh stop-servers.sh`.

## 준비

```bash
cp -R <Calendar 저장소>/docs/utils/sharpening-visual-qa <작업 폴더>/calendar-qa
cd <작업 폴더>/calendar-qa
mv mock-api.ts.txt mock-api.ts
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 bun install   # Chromium 이 캐시에 없으면 변수 없이 설치
mkdir -p shots
```

- 저장소 위치는 `CALENDAR_REPO` 로 바꾼다(기본 `/Users/hyunseokbyun/development/Calendar`).
- 아래 명령은 모두 `<작업 폴더>/calendar-qa` 에서 실행한다.

## 서버 띄우기 · 끝내기

```bash
sh start-servers.sh      # 모의 API + 개발 서버. mock.pid / dev.pid, mock.log / dev.log
sh restart-mock.sh       # 모의 API 만 다시(메모리 상태 초기화)
sh stop-servers.sh       # 두 pid 와 그 자손만 끝낸다. 인자 mock | dev 로 하나만
lsof -iTCP:3987 -iTCP:3988 -sTCP:LISTEN -P -n   # 포트 점유 확인
```

실제 개발 서버 명령(저장소 루트에서): `API_URL=http://localhost:3988 NEXT_PUBLIC_API_URL=http://localhost:3988 NEXT_TELEMETRY_DISABLED=1 node_modules/.bin/next dev -p 3987 -H localhost`

준비 확인: `curl -s http://localhost:3988/__mock/health`, `grep 'Ready in' dev.log`, `curl -s -o /dev/null -w '%{http_code}' -H 'Cookie: mock_session=user' http://localhost:3987/calendar` 가 `200`(세션이 없으면 `/login` 으로 307).

## 모의 API (`mock-api.ts`, bun, 포트 3988)

봉투는 `{ success, data }` / `{ success: false, error: { code, message } }`. 삭제는 204. 근거는 `entities/calendar/*`, `entities/ai/*`, `shared/constant/{api,ai}.ts`, `proxy.ts`, `shared/lib/auth-client.ts`.

- 경로: `GET /api/calendar/events/range?startDate&endDate` · `POST /events/create` · `GET /events/detail/:uid` · `PATCH|DELETE /events/:uid` · `GET|POST /groups` · `PATCH|DELETE /groups/:id` · `GET|POST /subscription` · `POST /subscription/regenerate` · `POST /subscription/regenerate-ics` · `GET /api/ai/providers` · `GET /api/ai/:provider/models` · `POST /api/ai/:provider/models/refresh` · `POST /api/ai/completions/stream`(SSE) · `GET /api/auth/get-session`.
- 종일 일정의 `endDate` 는 배타적(마지막 날 + 1일)으로 저장 · 응답한다(프런트가 하루를 뺀다). 상태 값은 소문자(`confirmed` 등)로 돌려준다.
- CORS: `Access-Control-Allow-Origin: http://localhost:3987`, `Allow-Credentials: true`, preflight 처리. 서버 측(proxy, 서버 액션)은 Cookie 를 그대로 넘겨 세션을 확인한다.

### 쿠키 스위치

| 쿠키 | 값 | 동작 |
| --- | --- | --- |
| `mock_session` | `user` | 로그인(`get-session` 이 `{ session, user }`). 없으면 `null` 이고 `/api/*` 는 401 |
| `mock_scope` | 문자열 | 상태 격리 키. `openContext` 가 컨텍스트마다 새 UUID 를 넣는다. 쓰기는 그 scope 의 메모리 상태를 바꾼다 |
| `mock_delay` | `<ms>` | 응답 지연(세션 조회 제외) |
| `mock_delay_on` | 이름들 | 지연을 걸 조회만 고른다 |
| `mock_fail` | 이름들 | 해당 조회를 500 `MOCK_FAIL` 로. `ai-stream` 은 스트림 시작 전 500, `ai-stream-mid` 는 스트림 도중 `event: error` |
| `mock_empty` | 이름들 | 빈 응답: `events`, `groups`, `ai-providers`, `ai-models`, `subscription`(구독 없음 -> 프런트가 생성 호출) |
| `mock_ai_status` | `reauth_required` \| `disabled` | AI 프로바이더 상태를 바꿔 활성 프로바이더 없음 상태로 |
| `mock_stream_delay` | `<ms>` | SSE 조각 간격(기본 12) |
| `mock_unauth` | 이름들 | 해당 조회를 401 `UNAUTHORIZED` 로(세션 조회는 그대로 성공). 프록시는 통과하고 API 만 거절하는 세션 만료 상황 |
| `mock_ai_reply` | `html` | AI 답변을 HTML · `javascript:` · `data:` 링크 · 이미지 구문(중첩 우회 포함)이 섞인 답변으로 바꾼다. 끝 표시는 `HTML 답변 끝` |

조회 이름: `session`, `events`, `event-write`, `groups`, `group-write`, `subscription`, `subscription-write`, `ai-providers`, `ai-models`, `ai-models-refresh`, `ai-stream`.

AI 프로바이더가 없는 상태(헤더에 AI 토글이 없어야 한다): `mock_empty=ai-providers`. 있는 상태가 기본.

구독이 없는 상태는 `mock_fail=subscription` 으로 만든다. `mock_empty=subscription` 은 프런트가 곧바로 생성(POST)해서 구독이 생긴다.

### 보조 엔드포인트

- `GET /__mock/requests?path=&method=&scope=&limit=` 받은 요청 기록, `DELETE` 로 비움
- `POST /__mock/reset[?scope=]`, `GET /__mock/state?scope=`, `GET /__mock/health`

### 시드 (오늘이 속한 달 기준 상대 날짜)

- 그룹 12개: 9색 전부(업무 ~ 기타, `bg-red-500` ~ `bg-pink-500`) + 숨긴 그룹(`isVisible: false`) + 50자 이름 그룹(`bg-blue-500`) + 9색 밖 색 그룹(`bg-teal-500`, 폴백 확인).
- 일정: 오늘 종일 + 오늘 시간 있는 2건, 3일짜리, 주를 넘기는 출장(토 ~ 화), 달을 넘기는 연휴(이번 달 끝 ~ 다음 달 초), 전월에서 이번 달로 들어오는 일정, 전월 칸 · 다음 달 칸에 걸친 일정, 하루에 8건 겹치는 날(제목이 `busy` 로 시작, 더보기 `+N개 더보기`), 긴 제목, 긴 설명 · 긴 장소, 미정 · 취소 상태, 그룹 없는 일정, 숨긴 그룹 일정 2건, 앞뒤 6개월의 일정(AI 컨텍스트용).
- 구독: `icsUrl` · `caldavUrl` · `token` · `icsToken` · `name`.
- AI: 프로바이더 2개(`anthropic`, `codex`, 둘 다 `active`), 긴 이름을 포함한 모델 목록, SSE(`event: delta` 의 `{ text }` 조각들, 끝에 `event: done`).

## 측정 도구

| 명령 | 내용 |
| --- | --- |
| `node smoke.mjs [--widths 380,1280] [--themes dark,light] [--screens login,home,about,calendar,calendar-ai] [--out smoke]` | 장면별 상태 · 콘솔 오류 · 하이드레이션 경고 · 실패 요청 · 달력 DOM 사실 · 스크린샷(`shots/<화면>-<폭>-<테마>.png`), `<out>.json` |
| `node shot.mjs <화면\|/경로> <폭> <dark\|light> [이름] [--full] [--coarse] [--no-prepare] [--session user\|-] [--cookie k=v]... [--storage k=v]... [--wait 선택자] [--click 선택자] [--scale 2]` | 한 장. 결과 JSON 에 콘솔 오류 · 실패 요청 · 달력 사실 포함 |
| `node zoom.mjs <화면\|/경로> <폭> <테마> <x> <y> <w> <h> [이름] [--selector css]` | 2배율 부분 확대 |
| `node example-check.mjs [검사 이름...]` | 새 검사 템플릿(AI 패널 폭, 그리드 폭, 굵은 포인터) |

화면 이름(`screens.mjs`): `login`, `home`, `home-logged-in`, `about`, `calendar`, `calendar-anon`(비로그인 -> `/login` 이동), `calendar-ai`, `calendar-ai-chat`, `calendar-no-ai`, `calendar-empty`, `calendar-sidebar-sheet`(768 미만), `calendar-more`, `calendar-event-detail`.

### `lib.mjs` 도우미

모든 스크립트는 이 폴더에서 `node <파일>.mjs` 로 실행한다. 새 검사는 `example-check.mjs` 를 복사해 `CHECKS` 만 바꾸고, 도우미는 `selfcheck.mjs` 에서 쓰는 방식을 따른다.

| 도우미 | 내용 |
| --- | --- |
| `launch()` / `openContext(browser, { width, height, theme, coarse, cookies, session, storage, scope, deviceScaleFactor, hideDevChrome, reducedMotion })` | 헤드리스 Chromium, 격리 컨텍스트. localhost 밖 요청은 끊고 `context.qa = { scope, blocked, apiRequests, failedRequests, badResponses }` 에 기록. `session` 기본 `user`, `-` 면 비로그인. 테마는 localStorage `theme` 로 먼저 심는다 |
| `gotoCalendar(page, { allowEmpty })` | `/calendar` 이동 후 그리드 · 날짜 칸 28개 이상 · 일정 막대 1개 이상이 그려질 때까지 기다린다. 안 그려지면 오류를 던진다(빈 화면은 `allowEmpty: true`) |
| `calendarFacts(page)` | 막대 수 · 그룹 행 수 · 더보기 버튼 · 날짜 칸 · AI 토글 / 패널 유무 · 제목 |
| `openAiPanel(page)` | 헤더 토글 클릭 후 입력창이 보일 때까지. 1280 이상 인라인 aside(폭 400), 미만 Sheet(640 미만 전체 폭, 이상 448 = `aiSheetWidth`) |
| `openSidebar(page)` | 768 이상은 인라인 사이드바 그대로, 미만은 헤더 버튼으로 Sheet 를 열고 그 컨테이너 선택자를 돌려준다 |
| `eventBarByTitle(page, 제목)` / `dateCell(page, 'YYYY-MM-DD')` | 막대 · 날짜 칸 로케이터 |
| `setTheme(page, 'dark' \| 'light')` / `readTheme(page)` | 실행 중 테마 전환(next-themes 와 같은 localStorage + storage 이벤트)과 읽기(html class · data-theme · color-scheme · body 배경) |
| `docOverflow(page)` | 문서 가로 넘침 px(0 이 정상) |
| `rectOf(page, 선택자)` / `rectsOf(page, 선택자)` / `heightOf` / `styleOf(page, 선택자, [속성])` | 첫 요소 사각형 / 모든 요소 사각형 / 높이 / 계산 스타일 |
| `surfacesInViewport(page)` | 보이는 떠 있는 표면(`OVERLAY_SELECTOR`)의 사각형과 `isInside`(뷰포트 안 여부) |
| `measure(page)` | 넘침 · 반경 · 굵기 · 그림자 · 겹선 · 행 높이 · 표면 밝기 · 잘린 글자 일괄 측정. 좁은 폭에서 `textClipped` 에 일정 막대 제목(짧은 글자 말줄임)이 나오는 것은 설계된 동작이다 |
| `focusLines(page, 선택자, i)` / `focusWalk(page, n)` | 포커스 선 수 / Tab 순회 |
| `attachConsole(page, { allowStatus })` + `consoleErrors` + `hydrationWarnings` + `collectQa(context, messages)` | 콘솔 오류 · 페이지 오류 · 하이드레이션 · Radix · 실패 요청 · 외부 차단 묶음 |
| `waitForApp` / `settle` / `screenshot(page, 화면, 폭, 테마, 접미)` | 테마 적용 · 하이드레이션 대기 / 네트워크 안정 대기 / `shots/` 저장 |
| `createRecorder()` / `runChecks(CHECKS, { only, recorder })` | `record(id, 검사, true\|false\|참고, 상세)` 로 PASS / FAIL / INFO 를 모으고, 러너가 묶음별로 줄을 찍은 뒤 개수 줄을 출력, FAIL 이 있으면 종료 코드 1. 묶음이 던지면 `check-threw` FAIL |
| `mockRequests(query)` | 모의 API 요청 기록 조회 |

상수: `BASE`, `MOCK`, `SHOTS`, `VIEWPORTS`(380 · 768 · 1024 · 1280 · 1920), `THEMES`, `SELECTORS`, `OVERLAY_SELECTOR`, `SIDEBAR_MIN_WIDTH`(768), `AI_INLINE_MIN_WIDTH`(1280, D-42), `AI_SHEET_MAX_WIDTH`(448), `aiSheetWidth(width)`.

## 후속 검사 (D-42 ~ D-47)

| 결정 | 스크립트 · 묶음 | 내용 |
| --- | --- | --- |
| D-42 | `checks-ai-marketing` `aiInline` · `aiResize`(1280 · 1920), `aiSheet`(380 · 768 · 1024), 경계 장면 `calendar-sheet-boundary-1280` / `checks-grid` `aiNarrow` / `checks-shell` `boundaries`(767 ~ 1280), `lines` | 1280 이상만 인라인. 1024 에서는 Sheet 이고 그리드 · 열 폭이 줄지 않는다 |
| D-43 | `checks-grid` `layout`(`checkGridLayout`) | 시작 조각 판정은 막대 왼쪽 칸 날짜 == aria-label 시작일. 모든 조각에 제목 · 말줄임, 색 띠 · 시작 여백 10px · 시작 반경 2px · 시간은 시작 조각에만, 이어지는 조각은 여백 6px · 반경 0. `주 넘김 출장`, `월 넘김 전월 행사`(그리드 첫날 앞에서 시작) 확인 |
| D-44 | `checks-shell` `errorState` | `mock_fail=events`(1280 · 380 × 다크 · 라이트), `mock_fail=groups`, `mock_unauth=events` 에서 한국어 오류 화면(role=alert · h1 · 다시 시도), 영어 · 오류 문구 없음, 쿠키를 지우고 다시 시도하면 달력이 그려짐 |
| D-45 | `checks-grid` `dblclick` · `menu` | 빈 제목, 종료일 < 시작일(제목 오류와 동시), 종료 시간 < 시작 시간. 문구가 해당 필드 아래 · 표면 안, aria-invalid, 영어 zod 문구 없음, 잘못된 저장은 요청 없음. 편집 팝오버도 같음 |
| D-46 | `checks-ai-marketing` `aiChat` · `aiMarkdown` | 마크다운 요소(제목 · 표 · pre/code · li · 인용 · strong), 원문 기호 없음, 크기 12 / 14px, 블록 간격 8px · 제목 앞 20px(FU-02), 패널 400 · 320 · 640 과 Sheet 380 · 1024 에서 말풍선 안 가로 스크롤, 스트리밍 도중 넘침 없음, `mock_ai_reply=html` 에서 실행 가능한 요소 · 링크 · 이미지 요청 없음 |
| D-47 | `checks-shell` `mobileSheet` · `mobileExport` | 380 Sheet 에 내보내기(CalDAV · .ics), CalDAV 대화상자가 Sheet 위에 열리고 Esc · 저장으로 닫히면 포커스가 Sheet 안 버튼으로, 구독 조회 실패면 구역 없음, `mock_empty=subscription` 은 생성 후 구역 표시 |

대표 장면: `node final-shots.mjs` 가 `shots/final-*.png` 와 `shots/followup-*.png`(후속 장면 11개)를 찍는다.

### 확인된 선택자(`SELECTORS`, 실제 DOM 기준)

| 이름 | 선택자 | 비고 |
| --- | --- | --- |
| `header` | `header[data-sticky-chrome='header']` | 높이 44(768 이상) / 40(미만), 안쪽 43 / 39 |
| `headerButtons` | 헤더 `button` | 사이드바 열기(768 미만) · AI 어시스턴트(토글, `aria-pressed`) · 오늘 · 이전 달 · 다음 달 |
| `weekdayRow` / `weekdayCell` | `[role=grid] > [role=row]:has(> [role=columnheader])` / `[role=columnheader]` | 7칸, sticky |
| `weekRow` | `[data-week-row]` | 6줄, `role=row` |
| `cell` | `[role=gridcell]` | 42칸, `aria-label` 이 `YYYY-MM-DD` |
| `eventBar` | `[data-week-row] .pointer-events-auto > [role=button]` | 보이는 막대 24개. `aria-label` = `제목, 시작 - 끝`. 같은 `aria-roledescription=draggable` 이 막대 안의 크기 조절 손잡이(`resizeHandle`, `aria-label` 끝 `조절`)에도 붙으므로 `draggable` 로 세지 않는다 |
| `moreButton` | `[data-week-row] button:has(> span.truncate)` | `+N개 더보기` |
| `sidebar` | `div.w-rail` | 768 미만에서는 `display:none`, 대신 `sheetContent` 안에 같은 목록 |
| `miniCalendar` / `groupList` / `exportArea` | `div.w-rail > div:nth-child(1 \| 2 \| 3)` | 미니 달력(역할 없음, 칸은 `span`) / 그룹 목록 / 내보내기 |
| `groupRow` | `[role=checkbox][data-group-id]` | 12개, 28px 높이 |
| `aiPanel` | `aside[aria-label="AI 어시스턴트"]` | 인라인과 Sheet 안 모두 이 aside |
| `sheetContent` / `sheetOverlay` | `[data-slot=sheet-content]` / `[data-slot=sheet-overlay]` | 사이드바(왼쪽, 폭 288)와 AI(오른쪽) 공용 |
