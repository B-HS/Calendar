# PROCESS — bcalendar (b-hub 연동 업데이트 · 버그 수정 · AI · 버그 헌팅)

> 베이스 룰: `~/.claude/convention/*`. 합의: [docs/acknowledge/2026-07-10-hub-sync-decisions.md](./acknowledge/2026-07-10-hub-sync-decisions.md)
> 런타임 bun. 커밋: 영어 명령형 평문, 브랜치 vercel.

## 작업 1 — 의존성 최신화 · 기준선 검증 (Phase 1)

- [x] a. 전체 의존성 최신화 (typescript 5.x 유지 · @types/node major 유지 · eslint 은 peer 호환 범위 내에서만)
- [x] b. next 16.2.x (정확버전 고정 갱신) + eslint-config-next 동반 갱신
- [x] c. 검증: `bunx tsc --noEmit` → `bun run build` → `bun test` (기준선 68 pass 유지)
- [x] d. 커밋 (영어 평문)

## 작업 2 — 보안 (Phase 2)

- [x] a. Workflow(opus·xhigh) 심층 보안 감사
- [x] b. 발견 이슈 중 심각·운영 지장 이슈 즉시 수정 (verifyCsrf 약점 포함 검토)
- [x] c. 리포트 docs/ 기록 + 커밋

## 작업 3 — groupId 소실 버그 (합의 10번, Phase 6)

- [x] a. 실패 테스트 작성으로 재현: updateEventAction 이 미변경 groupId 를 null 로 직렬화 → hub toEventPatch 가 그룹 해제로 처리
- [x] b. 수정: 미변경 필드는 undefined 로 생략 (`groupId: rest.groupId || null` 제거)
- [x] c. 테스트 통과 확인 + 커밋

## 작업 4 — AI 기능 (Phase 6, 구현 전 설계 컨펌 필수)

- [x] a. hub AI 인프라(멀티 프로바이더 프록시) 완성 후 착수
- [x] b. 계정에 AI 연동 시에만 기능 노출 (프로바이더 status active 게이팅)
- [x] c. context = 해당 계정의 모든 일정. 답변은 context 내용 기준으로만 하도록 강제하는 로직
- [x] d. 검증 + 커밋
- [x] e. 원격 hub 계약 재작업 — providers/models/completions(stream) 로 API 재정렬, 프로바이더 status·모델 선택 UI 추가 (커밋 28ad835, test 106 pass)

## 작업 5 — 심층 버그 헌팅 (4개월 유지보수 공백 대응)

- [x] a. Workflow(opus·xhigh) 코드베이스 버그 헌팅 → 리포트 docs/bug-hunt-2026-07-10.md
- [x] b. 발견 버그 수정: groupId 소실(dd87f32, 클라) · BUG-3 조회범위 6주 그리드 정렬(1a94aa8, 클라) · BUG-1 rrule 서버 전개 · BUG-2 overlap 조회(BUG-1/2 는 hyun-hub 서버측 수정)
- [ ] c. 미수정 잔여(low, 지시 시 수정): BUG-5 더보기 드로어 그룹 가시성 · BUG-6 부분 PATCH isAllDay 기본값 · BUG-7 월이동 로딩 폴백

## 작업 6 — 컨벤션 리팩토링 (합의 11번)

- [x] a. shared/ui/theme-provider.tsx function → arrow 전환 (수작업 코드)
- [x] b. calendar-grid.tsx dnd 데이터 `as` 단언 정리 (가능 범위)
- [x] c. 검증 + 커밋

## 진행 로그

- 2026-07-10: 정찰 완료(기준선 tsc PASS · test 68 pass), 합의 문서 기록, 체크리스트 작성.
- 2026-07-10: 작업 1 완료 — next 16.2.10 핀 갱신 · tsc/build/test 68 pass · 커밋 11cc361.
- 2026-07-10: 보안 감사 완료. uidSchema 경로문자 제약(test 68 pass). 커밋 f5aef92. 리포트: docs/security-audit-2026-07-10.md
- 2026-07-10: groupId 소실 버그 실패테스트 재현→수정(커밋 dd87f32, test 71 pass). 버그헌팅 6건 발견 → docs/bug-hunt-2026-07-10.md (BUG-1 rrule 전개·BUG-2 range overlap·BUG-3 그리드 후행주 누락이 high/medium, 수정은 지시 후).
- 2026-07-10: 작업 6(컨벤션) 완료 — theme-provider arrow, getEventDetailAction dead code 제거. test 71 pass. 커밋 3e3856a.
- 2026-07-10: BUG-3(조회범위-그리드 후행주 누락) 수정 — getMonthGridRange 로 조회 endDate 를 6주 그리드에 정렬(page.tsx·calendar-widget.tsx). test 72 pass. 커밋 1a94aa8.
- 2026-07-10: 작업 4(AI) 초판 — 전체 일정 context, context 기준 답변 강제, SSE 채팅 패널. test 92 pass. 커밋 86d7fe7.
- 2026-07-10: 작업 4(AI) 재작업 — 원격 hub 계약 재정렬(providers/models/completions·stream), 프로바이더 status(active) 게이팅·모델 선택 UI. test 106 pass. 커밋 28ad835.
- 2026-07-10: 모델 목록에 GPT-5.1 계열 구모델만 노출되던 문제는 hub 측 원인(codex client_version 구버전·fallback·캐시 stale)으로 확인 — hyun-hub 에서 수정(client_version 0.144.1, fallback 은 현행 Codex 라인업 전체 7종, 기본 조회는 API 응답 전체 노출, 캐시 자동 갱신은 사용자 결정으로 미도입). 이 레포 코드 변경 없음. **hub 배포 완료 후** "모델 새로고침"으로 캐시를 교체해야 전체 라인업이 노출됨.
- 2026-07-10: 모델 새로고침 버튼이 빈 목록일 때만 노출되어 구모델 캐시 상태에선 갱신 불가 → ai-chat-panel 에서 상시 노출(목록 있으면 아이콘 버튼, 비면 라벨 버튼)로 수정 + 첫 컴포넌트 테스트 3건 추가(109 pass).

## 작업 7 — Sharpening 재디자인 (2026-12-14 착수)

> 합의: [docs/acknowledge/2026-12-14-sharpening-redesign.md](./acknowledge/2026-12-14-sharpening-redesign.md) · 브랜치 `feat/sharpening-redesign` · 조사 · 결정: [docs/memory/sharpening-redesign/](./memory/sharpening-redesign/)
> 기준선(시작 전): `bunx tsc --noEmit` 오류 0 · `bun test` 109 pass · eslint 경고 3건(테스트 파일) · `bun run build` 통과

- [x] a. 설치: tarball 3개 `vendor/sharpening/` 복사, `lucide-react` 추가, `radix-ui` 1.8.4 · `tailwindcss` 4.3.5 갱신. 설치 뒤 tsc 0 · test 109 pass · build 통과
- [x] b. 조사(Workflow): 기능 목록 104개 · 컴포넌트 대응 · 배치안 · 교차 검증(지적 15건, blocker 0)
- [x] c. 결정 정리(`decisions.md` D-1 ~ D-29)
- [x] d. 기반: `globals.css` · 루트 레이아웃 · 테마 프로바이더 · 글꼴 · Toaster · TooltipProvider · 공용 보조 파일(`popover-anchor` · `group-swatch` · `swatch-radio-item`) · 문구 키 8개. tsc 0 · test 109 pass · eslint 0 · build 통과
- [x] e. 화면 묶음 병렬 구현 — A 셸 · 헤더 · 로딩/오류(opus), B 사이드바 · 그룹 · 내보내기(sonnet), C1 월 그리드 · 일정 막대 · 일정 메뉴(opus), C2 일정 오버레이(opus), D AI 패널(sonnet), E 홈 · 소개 · 로그인(sonnet). 통합(opus): 계약 K-* 11개 일치, tsc 0 · test 109 pass · eslint 새 경고 0 · build 통과. 월 그리드 불변 목록(상수 · `top-7` · `28` · 열 수식 · `data-week-row` · dnd 핸들러)은 diff 로 그대로임을 확인
- [x] f. 정리(D-29): 옛 `shared/ui` 10개 · 전환용 CSS 2줄 · 의존성 4개(`shadcn` · `tw-animate-css` · `vaul` · `framer-motion`) · `components.json` · `public/fonts` woff2 3개 · `shared/constant/motion.ts` 삭제. tsc 0 · test 109 pass · eslint 새 경고 0 · build 통과
- [x] g. 리뷰(Sharpening 규칙 2 · 기능 회귀 2) → 반박 검증 → 반영: 지적 16건 중 확정 14건(major 4, minor 10) 전부 반영, 반박 2건. tsc 0 · test 109 pass · eslint 새 경고 0 · build 통과. 결정 D-35 ~ D-41
- [x] h. 화면 확인: 모의 API + 개발 서버 + 헤드리스 Chromium, 폭 380 · 768 · 1024 · 1280 · 1920px x 라이트 · 다크. 검사 2,883건과 대표 장면 14개 FAIL 0(첫 실행 FAIL 83). 수정 커밋 `0274937`. tsc 0 · test 109 pass · eslint 경고 3건(기존) · build 통과
- [x] i. 결과 기록: [history/2026-12-15-sharpening-redesign.md](./history/2026-12-15-sharpening-redesign.md), [quality-assurance/2026-12-15-sharpening-redesign.md](./quality-assurance/2026-12-15-sharpening-redesign.md)(남은 문제 R-1 ~ R-9, 테스트 부채), 측정 도구 [utils/sharpening-visual-qa/](./utils/sharpening-visual-qa/README.md)
- [x] j. 병합: 작업 브랜치 push → Vercel 프리뷰 빌드 통과(GitHub 커밋 상태 success) → `vercel` fast-forward push(`bcb792d..fb088c2`, 커밋 9개) → 운영 배포 success, `https://calendar.gumyo.net/login` 200 과 `data-palette="neutral"` · `data-radius="micro"` 반영, 세션 없는 `/calendar` 는 `/login` 으로 307

### 작업 7 진행 로그

- 2026-12-14: 브랜치 생성, 설치(`2400df6`), 조사 워크플로(에이전트 4개).
- 2026-12-15: 결정 정리(`b579eeb`), 기반(`0c40353`). 화면 묶음 워크플로 도중 사용량 한도로 B · D · E 만 끝나고 A 는 일부, C1 · C2 는 시작 전에 멈췄다. 사용자 지시(지금까지 한 것은 작업 브랜치에 커밋만, 시작은 19시부터)에 따라 중간 상태를 커밋했다. 이 커밋은 tsc 오류 0 · `bun test` 109 pass 이지만 셸(`calendar-widget.tsx`)이 옛 배치라 `/calendar` 화면이 어긋난다(사이드바 폭 · 선을 셸이 넘기는 계약 K-A1 이 아직 반쪽). 빌드와 화면은 확인하지 않았다.
- 2026-12-15 저녁: 사용자 지시("지금 재개")로 화면 묶음 워크플로를 이어서 실행. A · C1 · C2 와 통합 완료, 커밋.
- 2026-12-15 밤: 정리(`6747406`) → 리뷰 반영(`43357f2`) → 화면 확인과 수정(`0274937`) → 결과 기록. 남은 것은 병합(j)과 QA 문서 4절의 결정 항목이다.
- 2026-12-15 밤: 병합 · 운영 배포 확인 완료. 남은 것은 [quality-assurance/2026-12-15-sharpening-redesign.md](./quality-assurance/2026-12-15-sharpening-redesign.md) 4절의 결정 항목(R-1 ~ R-9)과 5절 테스트 부채, 실제 계정 · 실기기에서의 사용자 확인이다.

## 작업 8 — 재디자인 후속 (결정 항목 반영, 2026-12-15 착수)

> 지시: [docs/acknowledge/2026-12-14-sharpening-redesign.md](./acknowledge/2026-12-14-sharpening-redesign.md) 후속 지시 6번 · 결정 D-42 ~ D-48 · 브랜치 `feat/redesign-followups`
> 기준선: `bunx tsc --noEmit` 오류 0 · `bun test` 109 pass · eslint 경고 3건(테스트 파일) · `bun run build` 통과 · 화면 측정 FAIL 0

- [x] a. 구현(Workflow): 그리드 · 폼 · 오류 화면(opus) — D-43 · D-44 · D-45 / AI · 셸(sonnet) — D-42 · D-46 · D-47. 커밋 `2899659` · `4e7c407` · `239b4f3`
- [x] b. 리뷰(opus): 지적 2건(blocker 1: 이미지 구문 중첩 우회로 외부 요청 가능, minor 1: 마크다운 간격) 모두 반영. 결정 D-49
- [x] c. 화면 재측정: 측정 스크립트를 새 동작에 맞추고 전체 재측정(3,056건과 대표 장면 25개 FAIL 0). tsc 0 · test 131 pass · eslint 경고 3건(기존) · build 통과
- [x] d. 결과 기록: 검증 결과 문서 4절, 이력 문서 후속 절, 측정 도구 보관본 갱신
- [x] e. 병합: 작업 브랜치 push → Vercel 프리뷰 빌드 통과 → `vercel` fast-forward push(`5f1a730..7179a64`, 커밋 5개) → 운영 배포 success, `https://calendar.gumyo.net/login` 200 · `/` 200 · 세션 없는 `/calendar` 는 `/login` 으로 307

## 작업 9 — Sharpening 을 npm 패키지로 전환 (2026-12-19)

> 지시: Sharpening 이 npm 에 게시됐으므로 `vendor/` tarball 대신 npm 에서 설치한다. 컴포넌트 패키지의 이름은 `@sharpening/shadcn` 에서 `@sharpening/core` 로 바뀌었다.

- [x] a. 의존성: tarball 3개(`vendor/sharpening/`) 의존을 지우고 `@sharpening/core` · `@sharpening/css` · `@sharpening/scrollbar-toc` `0.3.0` 을 npm 에서 설치. `bun.lock` 은 `lockfileVersion` 1 그대로. tarball 파일 삭제
- [x] b. import 경로 `@sharpening/shadcn/*` → `@sharpening/core/*`(코드 30개 파일, `app/globals.css` 의 테마 import 포함)
- [x] c. `0.3.0` 의 `Table` · `CodeBlock` 은 가로 스크롤을 안쪽 `VirtualScroll` 뷰포트가 맡는다(쓰던 tarball 과 다른 파일은 `table.tsx` · `code-block.tsx` · `virtual-scroll.tsx` 3개). 말풍선의 표 · 코드 블록 가로 스크롤 테스트를 새 구조(`[data-slot="virtual-scroll-viewport"]`)에 맞춤
- [x] d. 검증: `bunx tsc --noEmit` 오류 0 · `bun test` 131 pass · eslint 경고 3건(기존) · `bun run build` 통과
- 확인하지 못한 것: AI 답변의 표 · 코드 블록 가로 스크롤 막대가 바뀐 모습을 브라우저에서 보지 않았다
