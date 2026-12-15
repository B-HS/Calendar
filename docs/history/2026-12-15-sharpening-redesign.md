# Sharpening 재디자인 (2026-12-14 ~ 2026-12-15)

> 브랜치 `feat/sharpening-redesign` → `vercel` 병합 · 운영 배포 완료(2026-12-15). 합의: [../acknowledge/2026-12-14-sharpening-redesign.md](../acknowledge/2026-12-14-sharpening-redesign.md). 변환 기준 예제는 mail 저장소다.

## 무엇을 했나

| 구분 | 내용 | 커밋 |
| --- | --- | --- |
| 설치 | Sharpening tarball 3개(`vendor/sharpening/`), `lucide-react`, `radix-ui` 1.8.4, `tailwindcss` 4.3.5 | `2400df6` |
| 조사 · 결정 | 기능 목록 104개, 컴포넌트 대응, 배치안, 교차 검증(지적 15건) → 결정 D-1 ~ D-29 | `b579eeb` |
| 기반 | `globals.css`(Sharpening import 5줄), 루트 레이아웃(`data-palette` · `data-radius`, 패키지 Toaster · TooltipProvider, 글꼴 제거), 테마(`data-theme`), 공용 보조 파일, 문구 키 8개 | `0c40353` |
| 화면 | 사이드바 · 그룹 · 내보내기, AI 패널, 홈 · 소개 · 로그인, 헤더 | `59ae92b` |
| 화면 | 셸, 월 그리드 · 일정 막대 · 일정 메뉴, 일정 오버레이 5개, 통합 | `2b022f0` |
| 정리 | 옛 `shared/ui` 10개, 전환용 CSS 2줄, 의존성 4개(`shadcn` · `tw-animate-css` · `vaul` · `framer-motion`), `components.json`, 글꼴 파일 3개 | `6747406` |
| 리뷰 반영 | 규칙 리뷰 2 · 기능 회귀 리뷰 2 의 확정 지적 14건 | `43357f2` |
| 화면 확인 | 모의 API + 헤드리스 Chromium 으로 측정, 찾은 문제 수정 | `0274937` |

## 달라진 점 (사용자가 보는 것)

- 전체 모양: 반경 0 / 2px, 그림자 없는 표면, 1px 선 격자, 깊이 3단(사이드바 · 바탕 · 카드). 글꼴은 Sharpening 글꼴 목록.
- 셸: 전폭 헤더 한 줄(40/44px)에 브랜드 칸 · 월 제목 · AI 토글 · 오늘 · 이전 · 다음. 사이드바 256px. 모바일 사이드바는 아래 서랍에서 왼쪽 Sheet 로.
- 일정 막대: 색을 꽉 채우던 것을 옅은 색 면 + 시작 쪽 4px 색 띠 + 본문 글자색으로. 선택된 막대에 선이 보인다.
- 일정 · 그룹 우클릭 메뉴, 상세 · 편집 팝오버, 삭제 확인은 패키지 컴포넌트로. 삭제 확인은 AlertDialog.
- AI 패널: 1024px 이상은 옆에 붙고 그 미만은 오른쪽 Sheet. 프로바이더 · 모델 선택은 드롭다운 메뉴.
- 홈 · 소개 · 로그인: 등장 애니메이션을 없애고 정적으로 그린다.
- 함께 고친 동작: 폼 · 팝오버 입력에서 친 키가 그리드 동작을 일으키던 문제, 한글 조합 중 Enter 로 저장 · 전송되던 문제, 9색 밖 그룹 색이 투명하게 그려지던 문제.

## 진행 방식

메인 세션(fable)이 조율하고 구현은 Workflow 로 나눴다. 서브에이전트(Agent)는 쓰지 않았다.

| 단계 | 에이전트 | 모델 |
| --- | --- | --- |
| 조사 | 기능 목록 / 컴포넌트 대응 · 배치안 · 교차 검증 | sonnet / opus |
| 기반 | 1 | opus |
| 화면 묶음 | 셸 · 월 그리드 · 일정 오버레이 / 사이드바 · AI · 홈 · 로그인 | opus / sonnet |
| 통합 | 1 | opus |
| 정리 | 1 | sonnet |
| 리뷰 | 리뷰 4 · 검증 2 · 반영 1 · 측정 도구 준비 1 | opus · sonnet 혼합 |
| 화면 확인 | 기동 1 · 영역 3 · 최종 재측정 1 | opus · sonnet 혼합 |

화면 묶음 단계 도중 사용량 한도로 멈춰 중간 상태를 커밋(`59ae92b`)하고 이어서 진행했다.

## 병합

작업 브랜치 push → Vercel 프리뷰 빌드 통과 확인 → `vercel` fast-forward push(`bcb792d..fb088c2`) → 운영 배포 성공과 로그인 화면의 `data-palette="neutral"` · `data-radius="micro"` 반영 확인. 프리뷰 주소는 Vercel 인증 뒤에 있어 화면 내용은 보지 못했고 빌드 성공만 확인했다.

## 최종 수치

- `bunx tsc --noEmit` 오류 0, `bun test` 109 통과 0 실패, eslint 경고 3건(전부 시작 전부터 있던 것), `bun run build` 통과.
- 화면 측정: 폭 5종(380 ~ 1920px) x 라이트 · 다크, 검사 2,883건과 대표 장면 14개, FAIL 0(첫 실행 FAIL 83).
- 실제 API 데이터, 실제 터치 기기, Safari · Firefox, 실제 OAuth 로그인은 확인하지 못했다.

## 어디에 무엇이 있나

- 조사 · 결정 · 배치안 · 기반 메모: [../memory/sharpening-redesign/](../memory/sharpening-redesign/decisions.md)
- 검증 결과 · 남은 문제 · 결정이 필요한 것 · 테스트 부채: [../quality-assurance/2026-12-15-sharpening-redesign.md](../quality-assurance/2026-12-15-sharpening-redesign.md)
- 화면 측정 도구: [../utils/sharpening-visual-qa/](../utils/sharpening-visual-qa/README.md)

## 후속 작업 (2026-12-15, 브랜치 `feat/redesign-followups`)

검증 결과 문서의 결정 항목을 사용자 지시("다 추천대로")에 따라 반영했다.

| 내용 | 커밋 |
| --- | --- |
| 결정 기록(D-42 ~ D-48) | `14de64a` |
| 주마다 그려지는 일정 조각 모두에 제목 | `2899659` |
| 조회 실패 화면(`error.tsx`), 폼 검증 문구 한국어화 | `4e7c407` |
| AI 답변 마크다운 렌더링, AI 패널 옆 배치 기준 1280px, 모바일 사이드바 내보내기 | `239b4f3` |

진행: 구현 2개 병렬(그리드 · 폼 · 오류 화면은 opus, AI · 셸은 sonnet) → 리뷰(opus, 지적 2건 중 blocker 1건: 이미지 구문 우회) → 지적 반영과 측정 스크립트 갱신 · 전체 재측정 · 최종 검증(opus). 수치는 검증 결과 문서 4절에 있다.

병합: 작업 브랜치 push → Vercel 프리뷰 빌드 통과 → `vercel` fast-forward push(`5f1a730..7179a64`) → 운영 배포 성공 확인(2026-12-15). 로그인이 필요한 화면(이어지는 조각의 제목, 폼 검증 문구, AI 마크다운, 모바일 내보내기)은 운영에서 직접 보지 못했고 모의 API 화면 측정으로 확인했다.
