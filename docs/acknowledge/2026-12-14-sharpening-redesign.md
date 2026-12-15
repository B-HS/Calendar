# 합의 — Sharpening 재디자인 (2026-12-14)

브랜치: `feat/sharpening-redesign`(`vercel` 의 `bcb792d` 에서 분기). 전부 끝나면 운영 브랜치 `vercel` 로 병합한다(사용자 지시 4번).

## 사용자 지시

1. Sharpening 디자인 시스템(`/Users/hyunseokbyun/development/sharpning`)으로 현재 캘린더의 디자인을 바꾼다.
2. 변환 기준 예제는 mail(`/Users/hyunseokbyun/development/mail`)이다. 사용자가 잘 변환됐다고 평가한 저장소이므로 방식과 수준을 따른다.
3. 메인 세션(fable)은 조율만 한다. 서브에이전트(Agent)는 쓰지 않고 Workflow 로 진행하며, 에이전트 모델은 opus 와 sonnet 을 일의 성격에 맞게 나눈다.
4. (작업 중 추가) 다 끝나면 병합까지 한다 → 구현 · 리뷰 · 화면 확인이 끝난 뒤 `feat/sharpening-redesign` 을 `vercel` 로 병합한다.

## 메인 세션 결정 (지시 범위 안)

| # | 주제 | 결정 | 근거 |
| --- | --- | --- | --- |
| A-1 | 기능 보존 | 기존 기능은 전부 쓸 수 있어야 한다. 기능을 더하거나 빼지 않는다 | 지시는 디자인 변경이다. mail 합의 3번과 같은 조건 |
| A-2 | 블루프린트 | Sharpening 블루프린트에 억지로 맞추지 않는다. 맞는 컴포넌트가 없으면 로컬 컴포넌트를 Sharpening 토큰 · 규칙으로 칠한다 | mail 합의 3번 |
| A-3 | 설치 | tarball 3개(`css` · `scrollbar-toc` · `shadcn` 0.1.0)를 `vendor/sharpening/` 에 커밋하고 상대 경로로 의존한다. `lucide-react` 추가, `radix-ui` · `tailwindcss` · `@tailwindcss/postcss` 최신 | npm 미게시. mail `vendor/sharpening/` 과 해시가 같은 빌드(2026-12-13 17:26) |
| A-4 | 테마 | 팔레트 `neutral`, 반경 `micro` 고정. `next-themes` 는 `attribute={['class', 'data-theme']}`, 라이트 · 다크 · 시스템 유지. `d` 단축키 테마 전환 유지. 팔레트 · 반경 선택 UI 는 만들지 않는다 | mail D-3. 현재 없는 기능을 더하지 않는다 |
| A-5 | 글꼴 | `next/font/local` 의 M PLUS 1 Code · Nanum Gothic 을 지우고 Sharpening 글꼴 목록(`--sp-font-sans`, `--sp-font-mono`)을 쓴다 | mail D-2. 토큰 값을 앱에서 덮어쓰지 않는다 |
| A-6 | 아이콘 | 앱 코드는 hugeicons 유지. 패키지 내부의 lucide 는 그대로 둔다 | mail D-12 |
| A-7 | 그룹 색 | 그룹 색은 서버에 Tailwind 클래스 문자열(`bg-red-500` 등 9종)로 저장된 데이터다. 저장 값과 API 계약은 바꾸지 않고 표시 방식만 Sharpening 규칙 안에서 정한다 | 백엔드 변경은 범위 밖 |
| A-8 | 브랜치 · 커밋 · 병합 | 작업 브랜치에서 단계마다 커밋한다. 메시지는 최근 히스토리대로 영어 Conventional Commits. 끝나면 mail 과 같은 순서로 병합한다: 작업 브랜치 push → Vercel 프리뷰 빌드 통과 확인 → `vercel` fast-forward 병합 · push → 운영 배포 확인 | 사용자 지시 4번. `vercel` push 는 운영 배포이므로 검증이 모두 끝난 뒤에만 한다. 병합 지시가 `2026-07-10-hub-sync-decisions.md` 12번(push 는 별도 요청 시)의 요청에 해당한다 |
| A-9 | 진행 순서 | 조사(기능 목록 · 컴포넌트 대응 · 배치안) → 결정 → 기반(테마 · 전역 연결) → 화면 묶음 병렬 → 통합 · 정리 → 리뷰 → 화면 확인 | mail 진행 방식 |

세부 결정(컴포넌트 대응, 배치, 로컬 유지 목록)은 조사 결과가 나온 뒤 `docs/memory/sharpening-redesign/decisions.md` 에 쓴다.

## 후속 지시 (2026-12-15)

5. 병합 뒤 사용자가 실제 계정에서 정상 동작을 확인했다("잘되네").
6. 검증 결과 문서의 결정 항목(R-1 ~ R-9)은 "다 추천대로" 한다 → R-1 · R-2 · R-3 · R-4 · R-8 · R-9 는 고치고, R-5 · R-6 · R-7 은 그대로 둔다. 세부는 `docs/memory/sharpening-redesign/decisions.md` 의 D-42 ~ D-48.

메인 세션 결정: 브랜치 `feat/redesign-followups`(`vercel` 의 `5f1a730` 에서 분기)에서 재디자인과 같은 방식(Workflow, opus · sonnet 배분)으로 구현 · 리뷰 · 화면 재측정을 한 뒤, 같은 순서(작업 브랜치 push → Vercel 프리뷰 빌드 확인 → `vercel` fast-forward 병합 · push → 운영 배포 확인)로 병합한다. 근거: 지시 4번의 병합 방식을 사용자가 확인했고, 전역 규칙이 검증이 끝난 작업의 커밋 · push 를 승인 없이 하도록 정한다.
