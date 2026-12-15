# Sharpening 재디자인 — 결정 사항 (2026-12-15)

이 폴더의 조사 문서 3개(`feature-inventory.md` 기능 목록, `component-mapping.md` 컴포넌트 대응 · 전역 연결, `layout-spec.md` 배치안 · 구현 묶음)와 교차 검증 결과(지적 15건, blocker 0) 위에 메인 세션이 내린 결정이다. 문서끼리 다르면 **이 문서 → `layout-spec.md` → `component-mapping.md`** 순서로 따른다. 사용자 지시와 전제의 정본은 [../../acknowledge/2026-12-14-sharpening-redesign.md](../../acknowledge/2026-12-14-sharpening-redesign.md)(A-1 ~ A-9)다.

## 원칙

- 기존 기능은 전부 쓸 수 있어야 한다. 기준은 `feature-inventory.md` 의 F-001 ~ F-104 와 `layout-spec.md` 9절 기능 보존 표다.
- 월 그리드의 절대 배치 수식과 상수는 건드리지 않는다. `layout-spec.md` 3-1 불변 목록(`EVENT_HEIGHT` · `EVENT_GAP` · `MAX_VISIBLE_LANES` · `COLUMN_WIDTH_PERCENT`, `28` 과 `top-7`, `data-week-row`, 막대의 role · listeners, dnd id · data)이 기준이다.
- Sharpening 규칙의 정본은 `/Users/hyunseokbyun/development/sharpning/docs/ai/RULES.md`, 함정은 `PITFALLS.md`, 완료 점검은 `CHECKLIST.md` 다.

## 결정

| # | 주제 | 결정 | 근거 |
| --- | --- | --- | --- |
| D-1 | 그룹 색 표시 | 일정 막대 · 드래그 복제본 · 리사이즈 미리보기는 카드 바탕 + 저장된 색 클래스의 옅은 색 층(15%) + 시작 쪽 4px 색 띠 + `text-foreground`. 저장 문자열은 조합하지 않고 그대로 쓴다. 색 구분이 약하면 화면 확인에서 색 층 농도만 조정한다 | `layout-spec.md` 3-5, 12절 Q-1. 흰 글자를 500 채움에 얹으면 9색 중 indigo 만 4.5:1 을 넘는다(amber 2.15). A-7 |
| D-2 | AI 패널 분기 | `lg`(1024px) 이상 인라인, 미만은 오른쪽 Sheet | Q-2, mail 과 같음 |
| D-3 | 선택된 막대 | 1px `signal` 안쪽 아웃라인으로 표시하고 `focus-visible:outline-ring` 을 함께 둬 포커스와 구분한다 | Q-3, 교차 검증 I-03(PITFALLS F-09) |
| D-4 | 모바일 내보내기 | 모바일 사이드바 Sheet 에 내보내기를 넣지 않는다(지금도 없음). 알려진 공백으로 보고한다 | Q-4, A-1 |
| D-5 | 한글 조합 중 Enter | AI 입력, 그룹 이름 입력, 편집 팝오버 제목 세 곳 모두 `if (e.nativeEvent.isComposing) return` 을 둔다 | Q-5, I-01. 다시 쓰는 파일의 한 줄 수정 |
| D-6 | framer-motion | 지운다. 홈 · 소개 · 로그인은 정적으로 그린다. `shared/constant/motion.ts` 도 쓰임이 없어지면 지운다 | Q-6. 기본값이 reduced-motion 을 무시하고 길이가 120 ~ 180ms 규칙의 3 ~ 5배 |
| D-7 | 주말 색 | 일요일 `text-destructive`, 토요일 `text-info`. 요일 줄은 `bg-card` 에 둔다. RULES 3절(상태색은 의미가 있을 때만)과 부딪히지만 한국 달력의 관례 표기를 의미로 보고 받아들인다 | Q-7, I-14. 라이트 `bg-card` 에서 4.76 · 5.40 |
| D-8 | 헤더 브랜드 칸 | `md` 이상에서 정적 `bcalendar` 칸(`w-rail`)을 둔다. 링크가 아니다 | Q-8. 사이드바 수직선을 헤더까지 잇는다 |
| D-9 | 월 제목 크기 | `text-sm font-semibold` | Q-9 |
| D-10 | 그리드 키 처리 | (1) 이벤트 target 이 그리드 DOM 자손이 아니면 `onKeyDown` 을 일찍 끝낸다. (2) 상세 · 편집 팝오버의 `onEscapeKeyDown` 에서 `selectEvent(null)` 을 불러 지금의 "Esc = 선택 해제 + 닫기"를 지킨다. (3) 일정 메뉴가 닫힌 뒤 편집 팝오버를 여는 경우가 아니면 그리드로 포커스를 돌려 방향키 · Delete 가 계속 듣게 한다 | Q-10, I-07, I-08 |
| D-11 | 날짜 서랍 | 모든 폭에서 아래 Drawer, `sm` 이상 가운데 `max-w-xl` | Q-11 |
| D-12 | 접근성 이름 | 다시 쓰는 파일의 영어 고정 이름을 한국어 문구 키로 바꾼다. 새 키 8개는 `ko` · `en` · `ja` 에 함께 넣는다 | Q-12, i18n 키 일치 테스트 |
| D-13 | 삭제 확인 | 일정 · 그룹 삭제 확인은 `AlertDialog` | `component-mapping.md` Q-4 |
| D-14 | 색 선택기 | 패키지 `RadioGroup` + 로컬 `SwatchRadioItem`. 선택 상태는 바깥 1px 링으로만 보인다: `data-[state=checked]:border-transparent` 를 더하고 가운데 점은 숨긴다 | `component-mapping.md` Q-6, I-04 |
| D-15 | 견본 반경 | 비대화형 `GroupSwatch` 는 `rounded-none`, 누르는 `SwatchRadioItem` 은 컨트롤 반경 | I-10 |
| D-16 | 홈 강조 단어 | `text-signal` | `component-mapping.md` Q-8 |
| D-17 | 드래그 복제본 | 그림자 없이 `bg-popover` + 테두리 | RULES 4절 그림자 허용 목록 |
| D-18 | 더하지 않는 것 | AI 손잡이 키보드 조절, 아이콘 버튼 툴팁, 팔레트 · 반경 선택 UI, 사이드바 접기 | A-1. `TooltipProvider` 만 둔다 |
| D-19 | 숫자 표기 | 전역 `* { tabular-nums }` 대신 `<body className='tabular-nums'>` 하나로 상속시킨다. 포털로 그려지는 대화상자 · 팝오버 · 서랍도 body 아래라 함께 받는다. 표면마다 따로 주지 않아도 된다 | I-05. `font-variant-numeric` 은 상속 속성 |
| D-20 | 그룹 폼의 색 상태 | `useState<string>` 으로 두고 `group.color` 를 캐스트 없이 그대로 넣는다. 9색 밖의 저장 값은 선택 표시만 비고 저장 값은 보존된다 | I-02, A-7 |
| D-21 | 그룹 목록 스크롤 | 패키지 `ScrollArea` 대신 `div.min-h-0.flex-1.overflow-y-auto` 로 그린다 | I-09. Radix ScrollArea 의 `display: table` 래퍼 안에서는 `truncate` 가 동작하지 않는다 |
| D-22 | 로딩 스켈레톤 | 루트 `overflow-hidden`, 본문 행 `min-h-0 flex-1`, 격자 영역 `min-h-0 flex-1 overflow-hidden` 으로 넘침을 가둔다 | I-06 |
| D-23 | AI 토글 | 패키지 `Toggle size='bar'` 에 `text-foreground` 를 더하고 아이콘에 `aria-hidden='true'` | I-13, mail 헤더와 같음 |
| D-24 | 폼 구현 | 일정 폼 · 그룹 폼은 `useState` + zod `safeParse` 를 유지한다. react-hook-form 을 들이지 않는다 | I-14, A-1. 오류 키(`title` · `endDate` · `endTime`) 계약 유지 |
| D-25 | 상세 팝오버 | 조건 렌더를 유지한다. 닫힘 모션은 없다 | I-12, props 계약 유지 |
| D-26 | 유지하는 현행 동작 | 활성 프로바이더 · 모델이 없을 때 보내기를 누르면 입력만 비워지는 동작, token 없이 CalDAV 버튼이 반응하지 않는 동작은 그대로 둔다(보고만) | I-15, A-1 |
| D-27 | Toaster | 패키지 `Toaster` 를 쓰고 `richColors` · `toastOptions` 를 주지 않는다. `toast()` 호출 16곳은 그대로다 | `component-mapping.md` 4-2 |
| D-28 | 경계 · 위치 | Server / Client 경계와 `theme-provider.tsx` 위치는 그대로 둔다 | mail D-4, `component-mapping.md` Q-12 |
| D-29 | 정리 | 순서: 옛 `shared/ui` 사용처 0건 확인 → 옛 파일 삭제(`button` · `checkbox` · `context-menu` · `dialog` · `drawer` · `input` · `label` · `popover` · `scroll-area` · `separator`) → 전환용 CSS 2줄 삭제 → 의존성 제거(`shadcn` · `tw-animate-css` · `vaul` · `framer-motion`) → `components.json` · `public/fonts/*.woff2` 삭제. `calendar-empty.tsx` · `calendar-error.tsx` 는 재디자인 전부터 쓰이지 않던 파일이라 지우지 않고 패키지 컴포넌트로만 바꿔 둔다(보고) | I-11, `component-mapping.md` Q-13 |

## 교차 검증 지적 처리

| 지적 | 처리 |
| --- | --- |
| I-01 | D-5 |
| I-02 | D-20 |
| I-03 | D-3 |
| I-04 | D-14 |
| I-05 | D-19 |
| I-06 | D-22 |
| I-07 | D-10 (2) |
| I-08 | D-10 (3). 그룹 대화상자가 닫힌 뒤의 포커스 복귀는 묶음 B 가 가장 단순한 방법으로 맞추고 화면 확인 항목에 둔다 |
| I-09 | D-21 |
| I-10 | D-15 |
| I-11 | D-29 |
| I-12 | D-25 |
| I-13 | D-23 |
| I-14 | D-7, D-24 |
| I-15 | D-26 |

## 구현 중 추가 결정 (2026-12-15)

| # | 주제 | 결정 | 근거 |
| --- | --- | --- | --- |
| D-30 | 대화상자 안의 Esc | 일정 폼 Dialog 와 삭제 AlertDialog 안에서 누른 Esc 는 대화상자만 닫고 선택을 풀지 않는다. 전에는 포털 버블링(O-07)의 부산물로 선택이 풀렸다. 상세 · 편집 팝오버와 일정 메뉴의 Esc 는 선택도 푼다(D-10) | 통합 단계 판단. 삭제를 취소한 뒤 선택이 남아야 Delete 를 다시 누를 수 있다 |
| D-31 | 메뉴에서 삭제 | 일정 메뉴의 "일정 삭제"는 메뉴가 닫힌 뒤(약 120ms) 확인 대화상자를 연다 | 바로 열면 대화상자가 닫힌 뒤 포커스를 돌려줄 곳이 사라진 메뉴 항목이 된다. 그리드로 포커스를 준 다음 연다 |
| D-32 | 터치의 드래그와 길게 누르기 | 막대에서 dnd-kit 터치 드래그(200ms)와 메뉴 길게 누르기(700ms)가 겹치는 것은 그대로 둔다. 드래그 중 메뉴를 끄면 터치로 일정 메뉴를 여는 길이 없어진다 | 재디자인 전에도 같은 겹침이 있었다. 실기기 확인은 테스트 부채로 남긴다 |
| D-33 | 편집 팝오버의 종료일 오류 | 빨간 테두리만 보이던 것을 오류 문구(FieldError)까지 보인다 | 이미 계산하던 검증 결과의 표시. 검증을 더하지 않았다 |
| D-34 | 공용 조각 | 색 층 농도 `EVENT_TINT_OPACITY_CLASS`, 팝오버 간격 `POINTER_POPOVER_OFFSET_PX` 는 `shared/constant/calendar.ts`, 포인터 좌표 가상 앵커 `createPointerVirtualRef` 는 `shared/lib/utils.ts` 에 둔다. `GroupSwatch` 기본 클래스에 `block` 을 더했다 | 두 곳 이상에서 쓰인다. 색 층이 옅으면 상수 하나만 바꾼다 |

## 리뷰 반영 (2026-12-15)

Sharpening 규칙 리뷰 2개와 기능 회귀 리뷰 2개가 16건을 지적했고, 반박 검증에서 14건 확정(major 4, minor 10) · 2건 반박됐다. 확정 14건은 모두 반영했다. `layout-spec.md` 와 달라진 점은 아래가 정본이다.

| # | 지적 | 결정 | 근거 |
| --- | --- | --- | --- |
| D-35 | RC-01 그리드 포커스 선이 보이지 않음 | 그리드 컨테이너는 `outline-none`, 포커스 선은 감싸는 `main` 의 `::after`(1px `ring`, `z-40`, 평소 숨김)가 그린다 | 그리드 자신의 안쪽 아웃라인은 sticky 요일 줄과 날짜 칸에 네 변이 모두 가려진다(헤드리스 Chrome 재현으로 확인) |
| D-36 | RC-02 색 견본의 포커스가 보이지 않음 | `SwatchRadioItem` 의 채움을 20px 로 줄이고 1px 틈을 둔다(`bg-clip-content p-px`) | 채움 위에 그려진 `ring` 색 테두리는 대비가 1.1 ~ 2.2 뿐이다. 틈을 두면 표면 바탕 위에 그려진다 |
| D-37 | RC-03 · RC-04 막대의 선과 손잡이 | 시작 쪽 색 띠도 `-z-10` 으로 내려 선택 · 포커스 선이 네 변 모두 보이게 한다. 리사이즈 손잡이는 `tabIndex={-1}` 로 Tab 순서에서 뺀다 | 키보드 센서가 없어 손잡이에 포커스가 가도 할 수 있는 일이 없고 표시도 없었다 |
| D-38 | GC-01 · GC-03 상세를 띄운 채 키 조작 | 상세 팝오버는 열릴 때 포커스를 가져가지 않는다(`onOpenAutoFocus` 차단). Delete 로 삭제 확인을 열 때는 상세를 먼저 닫고 그리드에 포커스를 준 뒤 연다 | 재디자인 전에는 상세가 포커스를 받지 않아 Delete · 방향키가 그대로 들었다. 낙관적 삭제로 막대가 사라져도 포커스가 그리드로 돌아온다 |
| D-39 | GC-02 일정 폼 포커스 | 제목 입력의 `autoFocus` 를 지우고 Radix 의 첫 포커스에 맡긴다 | `autoFocus` 가 먼저 포커스를 잡으면 닫힌 뒤 그리드로 포커스가 돌아오지 않는다 |
| D-40 | GC-04 날짜 서랍 제목 | 행 제목은 말줄임 없이 줄바꿈한다 | 재디자인 전과 같은 표시 |
| D-41 | RC-05 ~ RC-08, RR-01, RR-02 | 상세 팝오버에 높이 상한과 본문 스크롤, 편집 팝오버 푸터는 `sm` 미만에서 세로로 쌓기, 두 팝오버에 `aria-label`, CalDAV 대화상자 본문 스크롤, AI 모델 메뉴에 높이 상한과 스크롤, `RootLayout` 을 arrow function 으로 | RULES 6절(떠 있는 표면의 뷰포트 안 배치 · 모바일 상하 배치), 7절(접근성 이름), 코드 규칙 |

반박된 2건: 소개 화면 CTA 제목 크기(RR-03, 설계가 정한 값), AI Sheet 의 같은 이름 세 번(RR-04, sr-only 제목 · 보이는 제목 · 영역 이름으로 역할이 다름).

## 후속 결정 (2026-12-15, 사용자 지시 "다 추천대로")

검증 결과 문서 4절의 R-1 ~ R-9 처리다. 앞의 결정과 다르면 이 절이 이긴다.

| # | 항목 | 결정 | 바뀌는 앞 결정 |
| --- | --- | --- | --- |
| D-42 | R-1 AI 패널 옆 배치 기준 | `xl`(1280px) 이상에서 인라인, 그 미만은 오른쪽 Sheet. `AI_PANEL_INLINE_MEDIA_QUERY = '(min-width: 80rem)'` | D-2(`lg`) |
| D-43 | R-2 이어지는 일정 조각의 제목 | 주마다 그려지는 조각 모두에 제목을 그린다. 시간과 시작 쪽 4px 색 띠는 일정이 실제로 시작하는 조각에만 둔다. 막대의 좌표 · 역할 · 드래그 로직은 그대로 | 기능 목록 F-063(제목은 시작 조각에만) |
| D-44 | R-3 조회 실패 화면 | `app/(app)/calendar/error.tsx` 를 둔다. 오류 경계 대체 화면과 같은 모양(`role='alert'`, 한국어 문구, 다시 시도 버튼). 오류 원문은 화면에 보이지 않는다 | `layout-spec.md` 9절 F-103(만들지 않음) |
| D-45 | R-4 폼 검증 문구 | 일정 폼 · 편집 팝오버의 검증 문구를 문구 키(`ko` · `en` · `ja`)로 보인다. 오류 키(`title` · `endDate` · `endTime`) 계약과 서버 쪽 검증 동작은 그대로 | D-24 는 유지(폼 구현 방식은 그대로) |
| D-46 | R-8 AI 답변 마크다운 | 어시스턴트 답변을 패키지 `Markdown` 으로 그린다. 사용자 메시지는 그대로 글자다. 답변에 든 HTML 이 실행되지 않아야 한다. 새 의존성은 들이지 않는다 | D-18(더하지 않는 것)의 예외 |
| D-47 | R-9 모바일 내보내기 | 모바일 사이드바 Sheet 에도 내보내기 구역을 넣는다(데스크톱과 같은 조건: 구독 정보가 있을 때) | D-4 |
| D-48 | R-5 · R-6 · R-7 | 그대로 둔다(라이트 테마 회색 조각, 다크 테마 다른 달 칸, 닫으면 사라지는 AI 대화) | 없음 |
| D-49 | AI 답변의 이미지 | 어시스턴트 답변의 이미지 구문(`![alt](주소)`)은 그리지 않고 alt 글자만 남긴다. 걸러 내기는 결과가 바뀌지 않을 때까지 되풀이한다(중첩 구문 우회 차단). 정규식은 `shared/constant/ai.ts` 의 `AI_MARKDOWN_IMAGE_PATTERN`, 패키지 파서의 이미지 패턴보다 넓다 | 없음. 외부 이미지는 클릭 없이 요청이 나가므로, 일정 내용에 숨긴 지시문이 일정 데이터를 주소에 실어 내보내는 통로가 된다 |

후속 구현 메모: `CalendarError`(`features/calendar/calendar-error.tsx`)는 문맥 없이 쓰는 공용 오류 화면으로 바뀌어 오류 경계와 `app/(app)/calendar/error.tsx` 가 함께 쓴다(D-29 의 "쓰이지 않는 파일" 에서 빠진다). 검증 문구 대응은 `entities/calendar/validate.ts` 의 `getEventFormErrors` 가 맡고 스키마의 message 는 바꾸지 않았다(서버 액션 경로의 문구 유지). Next 16.4 의 error 파일은 `{ error, retry }` 를 받는다.

## 진행 순서

`layout-spec.md` 11절을 따른다: 기반(F-1 ~ F-11) → 묶음 A(셸 · 헤더 · 로딩/오류) · B(사이드바 · 그룹 · 내보내기) · C1(월 그리드 · 일정 막대 · 일정 메뉴) · C2(일정 오버레이) · D(AI 패널) · E(홈 · 소개 · 로그인) 병렬 → 통합 → 정리(D-29) → 리뷰(Sharpening 규칙 · 기능 회귀) → 화면 확인(폭 380 ~ 1920px, 라이트 · 다크) → 병합.

모델 배분: 기반 · 묶음 A · 묶음 C1 · 통합 · 리뷰는 opus, 묶음 B · C2 · D · E · 정리는 sonnet.
