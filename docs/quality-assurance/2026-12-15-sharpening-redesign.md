# Sharpening 재디자인 검증 결과 (2026-12-15)

대상 브랜치 `feat/sharpening-redesign`. 결정은 [../memory/sharpening-redesign/decisions.md](../memory/sharpening-redesign/decisions.md), 측정 도구는 [../utils/sharpening-visual-qa/](../utils/sharpening-visual-qa/README.md)에 있다.

## 1. 실행한 검사

| 검사 | 결과 | 기준선(시작 전) |
| --- | --- | --- |
| `bunx tsc --noEmit` | 오류 0 | 오류 0 |
| `bun test` | 109 pass, 0 fail | 109 pass |
| `bunx eslint .` | 오류 0, 경고 3건(모두 `tests/features/calendar/lib/i18n.test.ts`) | 같은 경고 3건 |
| `bun run build` | 통과(`/` · `/about` · `/login` 정적, `/calendar` Partial Prerender) | 통과 |

- 단위 테스트는 화면을 거의 덮지 않는다. DOM 을 그리는 테스트는 `tests/features/ai-chat/ai-chat-panel.test.tsx` 하나다. 화면 회귀는 아래 2 · 3절의 리뷰와 화면 측정으로 확인했다.
- `eslint.config.mjs` 의 무시 목록에 `docs/**` 를 더했다. 보관한 측정 스크립트(`docs/utils`)가 앱 린트 대상에 들어가지 않게 하기 위해서다.

## 2. 코드 리뷰

- Sharpening 규칙 리뷰 2개, 기능 회귀 리뷰 2개가 16건을 지적했다. 지적마다 코드로 반박 검증해 14건 확정(major 4, minor 10), 2건 반박.
- 확정 14건은 모두 반영했다(커밋 `43357f2`, 결정 D-35 ~ D-41). 기능 회귀는 blocker 0건이었다.
- 월 그리드의 불변 목록(상수, `top-7` 과 `28`, 열 수식, `data-week-row`, dnd id · data · 핸들러)은 재디자인 전(`bcb792d`)과 diff 로 대조해 그대로임을 확인했다.

## 3. 화면 측정

모의 API + 개발 서버 + 헤드리스 Chromium 으로 실제 화면을 그려 좌표 · 계산 스타일 · DOM 상태 · 요청 기록을 단언했다. 폭 380 · 768 · 1024 · 1280 · 1920px, 테마 라이트 · 다크.

| 영역 | 검사 | 첫 실행 FAIL | 최종 FAIL |
| --- | --- | --- | --- |
| 셸 · 헤더 · 사이드바 · 그룹 · 내보내기 · 로딩/오류 (`checks-shell.mjs`) | 616 | 37 | 0 |
| 월 그리드 · 일정 막대 · 메뉴 · 오버레이 (`checks-grid.mjs`) | 882 | 17 | 0 |
| AI 패널 · 홈 · 소개 · 로그인 · 전역 (`checks-ai-marketing.mjs`) | 1385 | 29 | 0 |
| 대표 장면 14개 (`final-shots.mjs`) | 14 | - | 0 |

- 모든 장면에서 콘솔 오류 · 페이지 오류 · 하이드레이션 경고 · Radix 경고 · 실패 요청 0, 문서 가로 넘침 0.
- 확인된 것: 주 헤더 40/44px(테두리 포함), `md` 이상에서 x=256 수직선(헤더 브랜드 칸 = 사이드바)과 y=84 수평선(미니 달력 머리 = 요일 줄 = AI 머리) 일치, 380px 에서 헤더 한 줄 유지, 막대 드래그 이동과 끝 손잡이 리사이즈가 맞는 날짜로 PATCH, 폼 · 팝오버 입력의 키가 그리드 동작을 일으키지 않음, 메뉴 · 팝오버 · 대화상자가 닫힌 뒤 포커스 복귀, 떠 있는 표면이 380px 에서도 뷰포트 안.
- 일정 막대의 15% 색 층: 9색과 폴백 색 모두 두 테마에서 글자 대비 12.4:1 이상, 시간 글자 5.3:1 이상. 색 층 농도는 `opacity-15` 로 유지했다.

### 화면 측정에서 고친 것 (커밋 `0274937`)

| 파일 | 내용 |
| --- | --- |
| `shared/lib/utils.ts`, `shared/ui/group-swatch.tsx`, `shared/ui/swatch-radio-item.tsx`, `features/calendar/calendar-event.tsx`, `features/calendar/calendar-grid.tsx` | 9색 밖의 저장 색(Tailwind 가 만들지 않는 클래스)은 폴백 회색으로 그린다(`resolveGroupColor`). 전에는 색 띠와 색 층이 투명했다. 저장 값은 바꾸지 않는다 |
| `widgets/calendar/calendar-widget.tsx` | 모바일 사이드바 Sheet 를 연 채 `md` 이상으로 넓히면 Sheet 를 닫는다. 전에는 오버레이가 남았다 |
| `features/calendar/calendar-sidebar.tsx` | 낮은 창에서 사이드바 전체가 스크롤되게 하고 그룹 구역에 최소 높이를 둔다. 내보내기 버튼에 닿을 수 있다 |
| `features/calendar/calendar-loading.tsx` | 스켈레톤의 버튼 칸 폭과 사이드바 줄을 실제 셸에 맞췄다 |
| `features/calendar/calendar-context-menu.tsx` | 일정 메뉴에 폭 · 높이 상한과 스크롤, 긴 그룹 이름 말줄임 |
| `features/calendar/calendar-event-edit-popover.tsx` | 팝오버 폭 288 → 304px(색 견본 9개가 한 줄에 들어가게) |
| `features/ai-chat/ai-chat-input.tsx` | 보내기 · 중지 버튼에 서로 다른 key |
| `widgets/home/home-widget.tsx`, `widgets/about/about-widget.tsx` | 홈 히어로가 남는 높이를 채우게 하고, 소개 설명문에 최대 폭 |

## 4. 남은 문제와 결정이 필요한 것

| # | 내용 | 선택지 | 권고 |
| --- | --- | --- | --- |
| R-1 | 1024px 폭에서 AI 패널(400px)을 옆에 열면 그리드 열이 52px 로 줄어 제목이 2 ~ 3글자만 보인다. 손잡이로 320px 까지 줄일 수 있다 | (a) 인라인 문턱을 1280px 로 올리고 그 미만은 Sheet (b) 1280px 미만은 기본 폭 320px (c) 그대로(mail 과 같음) | (a). 지금은 (c). `shared/constant/ai.ts` 의 `AI_PANEL_INLINE_MEDIA_QUERY` 하나와 측정 스크립트를 함께 고친다 |
| R-2 | 그리드 첫 날보다 앞에서 시작한 일정과, 주를 넘겨 이어지는 조각에는 제목이 없다(제목은 시작 조각에만). 재디자인 전과 같은 동작이지만 옅은 색 층에서는 빈 띠로 보인다 | (a) 그대로 (b) 주마다 보이는 첫 조각에 제목을 그린다 | (b)를 후속 작업으로. 표시 동작이 바뀐다 |
| R-3 | 일정 조회가 500 이면 Next 기본 영어 오류 화면이 뜬다. `app/(app)/calendar/error.tsx` 가 없다(재디자인 전부터) | (a) 그대로 (b) `error.tsx` 추가 | (b)를 후속 작업으로 |
| R-4 | 일정 폼 검증 문구가 zod 기본 영어다(재디자인 전부터). `entities/calendar/validate.ts` | (a) 그대로 (b) 한국어 문구 키 추가 | (b)를 후속 작업으로 |
| R-5 | 라이트 테마에서 폴백 회색 일정의 이어지는 조각이 다른 달 칸 위에서 거의 보이지 않는다(그룹 없는 여러 날 일정이 다른 달 칸에 걸칠 때만) | (a) 그대로 (b) 막대에 1px 테두리 (c) 이어지는 조각에도 색 띠 | (a). 실데이터에서 자주 보이면 R-2 와 함께 (c) |
| R-6 | 다크 테마에서 다른 달 칸과 이번 달 칸의 바탕 차이가 작다(대비 1.07). 달 경계는 흐린 날짜 숫자가 알려 준다 | (a) 그대로 (b) 다른 달 칸을 한 단계 더 어둡게 | (a). 토큰 값의 문제다 |
| R-7 | AI 패널을 연 채 1024px 경계를 넘거나 Sheet 를 닫으면 대화가 사라진다. 닫으면 대화가 사라지는 것은 재디자인 전과 같다 | (a) 그대로 (b) 대화 상태를 위젯 위로 올린다 | (a) |
| R-8 | AI 답변의 마크다운이 원문으로 보인다(재디자인 전부터) | 패키지 `Markdown` 으로 그리기 | 별도 기능 작업 |
| R-9 | 모바일(768px 미만) 사이드바에 내보내기가 없다(재디자인 전부터, D-4) | Sheet 에 내보내기 추가 | 별도 결정 |

유지하기로 한 것: 비활성 보내기 버튼의 색(패키지 표준), 오류 토스트의 오른쪽 아래 위치(패키지 기본), 그룹 추가 버튼 24px(터치에서는 44px 영역), 선택 날짜가 기본으로 오늘이라 오늘 칸에 선택 채움과 오늘 표시가 함께 보이는 것.

## 5. 테스트 부채

| 항목 | 재현 조건 | 생략 이유 | 남은 위험 | 필요해지는 시점 |
| --- | --- | --- | --- | --- |
| 실제 API 데이터 | 운영 hub 에 로그인한 `/calendar` | 측정은 모의 API 시드로만 했다 | 응답 형식 차이(상태 값 대소문자 등)로 표시가 어긋날 수 있다 | 병합 직후 사용자 확인 |
| 실제 터치 기기 | iOS · Android 에서 막대 길게 누르기, 그룹 행 길게 누르기, AI 손잡이 | 헤드리스 Chromium 의 coarse 에뮬레이션으로 크기만 쟀다 | 드래그(200ms)와 메뉴 길게 누르기(700ms)가 겹쳐 드래그 중 메뉴가 열릴 수 있다(D-32, 재디자인 전에도 같은 겹침) | 모바일에서 일정 이동이 불편하다는 제보 |
| Safari · Firefox | 같은 화면 | Chromium 만 썼다 | 포커스 선(`:has()` + `::after`), `field-sizing`, 가상 앵커 팝오버 위치 | 해당 브라우저 사용자 제보 |
| 실제 OAuth 로그인 | GitHub · Google 버튼 | 외부 요청을 막았다. `/api/auth/sign-in/social` POST 까지만 확인 | 로그인 뒤 이동 | 병합 직후 사용자 확인 |
| 한글 IME 조합 중 Enter | 그룹 이름, 편집 팝오버 제목, AI 입력 | 합성 이벤트로 AI 입력만 확인 | 조합 중 Enter 가드(D-5)가 실제 IME 에서 다르게 동작 | 한글 입력 중 저장이 두 번 된다는 제보 |
| 키보드로 컨텍스트 메뉴 열기 | Shift+F10 | 헤드리스에서 이 키로 `contextmenu` 가 만들어지지 않는다 | 키보드만으로 일정 · 그룹 메뉴에 닿는지 | 접근성 점검 |
| 주 · 달을 넘기는 드래그, 가운데 조각 드래그 | 여러 주에 걸친 막대 | 같은 주 이동과 끝 손잡이 리사이즈만 확인. 드래그 로직은 바꾸지 않았다 | 낮음(로직 diff 없음) | 드래그 로직을 고칠 때 |
| en · ja 화면 | `locale` 이 영어 · 일본어일 때 | 화면은 `ko` 고정이다 | 새 문구 키 8개의 길이 | 다국어 화면을 켤 때 |
| 운영 글꼴 | Pretendard 가 설치된 환경 | 테스트 브라우저에 없어 시스템 글꼴로 그려졌다 | 글자 폭 차이로 말줄임 위치가 다를 수 있다 | 글자 잘림 제보 |
| 2560 · 3840px, `prefers-reduced-motion`, RTL | 해당 환경 | 범위 밖으로 두었다 | 넓은 화면의 빈 공간 | 해당 환경 지원을 정할 때 |

## 6. 재디자인 전부터 쓰이지 않던 코드 (보고만, 지우지 않음)

- `features/calendar/calendar-empty.tsx`(`CalendarEmpty`), `features/calendar/calendar-error.tsx`(`CalendarError`): 어디서도 import 하지 않는다. 옛 Button import 만 패키지로 바꿔 두었다.
- `entities/calendar/query.ts` 의 `useRegenerateToken` · `useRegenerateIcsToken`, `entities/calendar/api.ts` 의 `createSubscriptionAction`: 외부 참조 0건.
- `package.json` 의 `@dnd-kit/utilities`: 앱 코드 참조가 보이지 않는다.
