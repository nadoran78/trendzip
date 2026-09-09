# 작업 목록

## 작업 상태

- `READY`: 목적과 우선순위가 정리되어 시작할 수 있다.
- `IN_PROGRESS`: `develop` 또는 작업 브랜치에서 구현 중이다.
- `BLOCKED`: 외부 결정이나 선행 작업이 필요하다.
- `REVIEW`: 구현과 검증이 끝나 병합을 기다린다.
- `DONE`: 기준 브랜치에 병합됐다.

## 작업 선택 규칙

1. 일반적인 단일 작업은 `develop`에서 직접 진행할 수 있다.
2. 병렬·장기·실험 작업은 작업 ID별 `codex/*` 브랜치로 격리한다.
3. 같은 작업을 다른 세션에서 이어갈 때는 기존 작업 위치를 사용한다.
4. `develop`에서 진행하는 `ACTIVE` 작업은 한 번에 하나만 둔다.
5. `ACTIVE`에는 `IN_PROGRESS`, `BLOCKED`, `REVIEW` 작업만 둔다.
6. `READY`는 위에서 아래 순서로 우선하며 최대 5개만 유지한다.
7. 작업을 시작하기 전에 목적, 범위, 제외 범위, 완료 조건과 검증 방법을 확인한다.
8. 세션을 마칠 때 마지막 갱신일, 진행 상황, 다음 행동과 검증 결과를 갱신한다.
9. `DONE`은 `develop` 직접 작업의 완료 또는 작업 브랜치의 `develop` 병합을 뜻한다.
10. 완료 이력은 최근 5개만 남기고 나머지는 Git 로그에서 확인한다.

## ACTIVE

### MEDIA-008 작품형 숏폼 출연진 근거 보강

- 상태: REVIEW
- 브랜치: codex/media-008-work-cast-context
- 등록일: 2026-09-09
- 시작일: 2026-09-09
- 마지막 갱신: 2026-09-09
- 다음 행동: 변경을 검토하고 `develop` 병합 여부를 결정한다. `스캔들`을 다시 만들려면 공식 작품 페이지 등 출연 관계 원문을 수집하는 후속 작업이 필요하다.

#### 목적

- 드라마·영화·시리즈·작품 카테고리의 숏폼이 작품명만 나열하지 않고, 검증된 출연진 최소 한 명을 요약과 개요 내레이션에 포함하게 한다.

#### 범위

- 같은 영상의 제목·설명·태그 근거를 각각 fact card로 보존하고, 정확히 같은 원문·역할만 중복 제거한다.
- 작품형 후보에서는 제목 또는 설명의 `출연`·`주연`·`캐스팅` 표현을 포함하는 `PERSON_WORK_LINK` 근거와 `castMembers` 1~3명을 요구한다. 태그만으로는 출연 관계를 확정하지 않는다.
- Gemini 선택·작성 결과와 결정적 fallback 모두가 검증된 출연진을 포함하도록 검증·1회 보정·dry-run 진단을 연결한다.

#### 제외 범위

- 기존 렌더 MP4 또는 이미 등록·결정된 운영 이력의 수정
- 외부 작품 DB 추가, YouTube 업로드·공개 자동화

#### 완료 조건

- 작품형 선택에 출연진 근거가 없으면 `WORK_CAST_CONTEXT_REQUIRED`로 한 번 보정하고, 최종적으로 검증되지 않으면 초안을 만들지 않는다.
- 선택된 출연진이 요약과 개요 내레이션, 해당 fact ID에 모두 연결된다.
- 미디어 전체 테스트와 타입 검사가 통과한다.

#### 진행 상황

- `스캔들` 로컬 렌더의 source manifest에 있던 인물 연결 태그가 영상 단위 중복 제거로 유실되던 문제를 확인했다.
- 동일 영상의 서로 다른 원문·역할을 보존하고, 작품형의 출연진 사실 근거와 작성 결과를 검증하도록 구현했다. dry-run selection에도 `castMembers`를 기록한다.
- 실제 `스캔들` 재생성에서 공식 예고편은 줄거리만, 다른 영상은 인물 태그만 제공해 `WORK_CAST_CONTEXT_REQUIRED`로 실패한 것을 확인했다. 이 경우 Gemini가 태그를 출연 근거로 재사용하지 않도록, 제목·설명에 출연 관계 원문이 없는 작품 후보를 선택 전 제외하도록 보완했다. 남은 운영 후보가 없을 때는 외부 호출 전에 `NO_CAST_ELIGIBLE_CANDIDATE`로 종료한다.

#### 관련 코드

- `media/scripts/editorial-work-context.mjs`
- `media/scripts/gemini-editorial-planner.mjs`
- `media/scripts/editorial-brief.mjs`
- `media/scripts/editorial-writer-validation.mjs`
- `media/scripts/editorial-draft-composer.mjs`

#### 검증

- 상태: PASS
- `cd media && npm test` — 147개 통과
- `cd media && npm run typecheck` — 통과
- `git diff --check` — 통과

#### 인계 메모

- 현재 로컬 결과물 `media/out/operational-renders/7/2026-09-09T04-27-26-597Z`는 등록·검수 전 `DRAFT`의 불변 렌더다. 이 브랜치의 규칙 적용 대상이 아니므로 파일을 덮어쓰지 않는다.
- 같은 사건을 새로 생성하려면 운영 검수에서 기존 초안을 `REJECTED`로 기록해 동일 사건 중복 차단을 해제한 뒤, 새 근거로 `draft:prepare`를 실행한다. 현재 `스캔들` 데이터로는 출연 관계가 검증되지 않으므로 이 작업의 자동 선정 대상이 아니다.

### APPINTOSS-004 앱인토스 심사 제출 요건 확정

- 상태: IN_PROGRESS
- 브랜치: develop
- 등록일: 2026-09-06
- 시작일: 2026-09-06
- 마지막 갱신: 2026-09-06
- 다음 행동: 출시된 미니앱에서 Worker CORS 복구 뒤 피드·랭킹·키워드 상세 데이터 로드를 확인하고, 연령·고객 고지·YouTube iframe 관련 잔여 운영 결정을 정리한다.

#### 목적

- 앱인토스 정식 심사 전에 콘솔 입력값·약관·고객 문의·개인정보처리방침·YouTube 공식 iframe 예외를 확인해 제출 가능 여부와 남은 운영자 결정을 명확히 한다.

#### 범위

- 콘솔의 표시 이름·아이콘·기본 색상·카테고리·서비스 소개·검색 키워드·고객 문의 채널·개인정보처리방침 URL을 현재 웹 서비스와 대조한다.
- 제휴 약관 동의의 위치와 전제 조건을 콘솔 또는 공식 지원 채널에서 확인하고, 즉시 처리 가능한 항목과 운영자 판단이 필요한 항목을 분리한다.
- YouTube 공식 iframe의 내장 `YouTube에서 보기` 동작이 심사 범위에서 허용되는지 앱인토스 채널톡에 확인하고 답변을 보관한다.
- 실제 출시 Origin `https://trendzip.apps.tossmini.com`의 Worker BFF CORS와 공개 읽기 API를 재검증할 최종 체크리스트를 만든다.
- 심사 제출 직전 `.ait` 재빌드·테스트 푸시·iOS 실기기 회귀 검증 절차와 제출 메모 초안을 정리한다.

#### 제외 범위

- 심사 제출·정식 출시 실행, 광고·결제·로그인·푸시 기능 추가
- WebView 기능 확장이나 Worker BFF의 신규 경로 추가

#### 완료 조건

- 제출 항목별 완료·미완료·담당자 상태와 근거 링크가 문서화된다.
- 약관과 YouTube iframe 외부 이동에 대한 확인 경로가 결정된다.
- 출시 Origin과 실기기 최종 회귀 검증 절차가 재현 가능하게 정리된다.

#### 진행 상황

- 워크스페이스 대표관리자의 제휴 약관 동의와 `20260905-10` 초기 번들 검수 `APPROVED` 뒤, 2026-09-06에 첫 정식 출시가 완료됐다. 콘솔 상태는 `OPEN`이고 라이브 번들은 `20260905-10`이다.
- 출시 뒤 2026-08-25 SDK Origin 전환으로 새 정식 Origin `https://trendzip.apps.tossmini.com`이 기존 Worker allowlist에 없음을 확인했다.
- Worker `f0b99b6b-af6e-4247-8792-f1a54b759814`에 정식 서비스·QR 테스트 Origin 두 개만 허용하도록 재배포했다. 새 정식 Origin의 preflight와 세 읽기 API CORS는 통과했고, 구 Origin은 CORS 헤더를 받지 않는다.
- 조사 결과와 제출 순서는 `docs/ops/appintoss-submission-checklist.md`에 기록했다.

#### 검증

- 상태: REVIEW
- 콘솔 읽기 전용 조회: 앱 정보·메타 검토·출시 판정·번들·라이브 버전·번들 검수 요청 상태 확인
- Worker BFF: 새 정식 Origin `https://trendzip.apps.tossmini.com`의 `OPTIONS /api/feed` `204`, `GET /api/feed`, `GET /api/keywords`, `GET /api/keywords/252/explain` `200`과 정확한 CORS 헤더 확인. QR Origin도 `200`, 구 Origin은 CORS 헤더 미반환 확인.

#### 관련 코드

- `apps-in-toss/apps-in-toss.config.ts`
- `workers/appintoss-bff/src/handler.ts`
- `docs/ops/appintoss-submission-checklist.md`

#### 인계 메모

- 제휴 약관 동의와 정식 출시·번들 검수 요청은 사용자 명시 승인 없이는 실행하지 않는다.
- Worker CORS 설정만 바뀌었으므로 `.ait` 재빌드·재출시 없이 즉시 반영됐다. 출시된 토스 앱의 실제 데이터 로드 확인이 남아 있다.

### APPINTOSS-005 앱인토스 피드형 광고 도입

- 상태: IN_PROGRESS
- 브랜치: codex/appintoss-005-feed-ad
- 등록일: 2026-09-07
- 시작일: 2026-09-07
- 마지막 갱신: 2026-09-07
- 다음 행동: 출시 후 콘솔 광고 분석의 요청·수신·노출 지표를 확인하고, APPINTOSS-006 진단 보정 결과를 반영한다.

#### 목적

- Trendzip 영상 피드에 정책을 준수하는 단일 이미지 강조형 배너 광고를 추가해 인앱 광고 연동·분석 흐름을 검증한다.

#### 범위

- 네 번째 영상 카드 뒤의 이미지 강조형 배너 광고 한 개
- 광고 SDK 지원 여부, 초기화·렌더링 실패·No Fill 시 안전한 미노출과 cleanup 처리
- 광고 그룹 ID의 공개 빌드 설정, 테스트 ID QR 검증 및 출시 후 광고 분석 확인 절차

#### 제외 범위

- 전면형·보상형 광고, 광고 자동 갱신, 클릭 유도, 랭킹·키워드 상세·YouTube 플레이어 광고
- 수익 목표 달성이나 유료 트래픽 확보

#### 진행 상황

- 운영자가 앱인토스 콘솔에서 이미지 강조형 배너 광고 그룹의 Google 적용을 완료하고, 발급된 운영 `adGroupId`를 공개 빌드 설정에 반영했다.
- 코드에는 ID가 비어 있으면 광고를 렌더링하지 않는 피드형 슬롯과 SDK 어댑터를 구현했다.
- 공식 테스트 ID를 포함한 번들 `20260907-11`(`01a07980-1e20-7206-a134-845171268485`)을 2026-09-07에 업로드·컴파일하고 본인 기기로 테스트 푸시했다.
- 운영 `adGroupId`를 반영한 번들 `20260907-12`(`01a07a19-5def-7ee9-936b-43073c39d200`)은 2026-09-07에 검토 승인·정식 출시됐다. 콘솔의 광고 그룹은 `ENABLED`, 제한 없음 상태이며, 분석 데이터는 아직 충분하지 않다.

#### 완료 조건

- QR 실기기에서 테스트 광고를 확인하고, 운영 광고는 정식 출시 후 실제 피드와 콘솔 분석에서 확인한다.
- 피드·세대 전환·영상 재생·뒤로 가기에서 광고 중복·빈 공간·레이아웃 겹침이 없다.
- 콘솔 분석에서 광고 요청과 노출 성공을 확인하고 첫 7일 관찰 항목을 기록한다.

#### 관련 코드

- `apps-in-toss/src/lib/toss-ads.ts`
- `apps-in-toss/src/components/feed-ad-slot.tsx`
- `apps-in-toss/src/screens/feed-screen.tsx`
- `docs/ops/appintoss-feed-advertising.md`

#### 검증

- 상태: PENDING
- 자동 검증: 앱인토스 lint·typecheck·단위 테스트 23건·`.ait` 빌드 통과
- 콘솔 검증: 테스트 번들 `20260907-11`은 `CREATED`, `isTested=true`, SDK `3.1.1`이고, 운영 광고 ID 번들 `20260907-12`는 `APPROVED`, `deployed=true`, SDK `3.1.1`임을 확인
- 운영 검증: 테스트 광고 QR 검증을 완료했으며, 운영 광고의 실제 노출과 분석 지표 확인 및 APPINTOSS-006 진단 보정이 필요

#### 인계 메모

- 운영 `adGroupId`는 공개 식별자이지만, Cloudflare Access 자격증명·API 키처럼 환경변수 비밀값으로 취급하지 않는다.
- Google 적용 상태와 광고 분석 확인은 운영자만 수행한다. 운영 광고 ID는 출시 번들에만 사용하고, QR 테스트에는 공식 테스트 ID만 사용한다.

## READY

현재 준비된 작업 없음.

## LATER

- 후속 메모: 사람 승인 이후 YouTube와 SNS 쇼츠 업로드를 자동화할지 운영 데이터가 더 쌓인 뒤 검토한다.
- 후속 메모: 내레이션·자막·장면 구성 등 쇼츠 영상 품질 개선 방향을 실제 게시 결과를 바탕으로 정리한다.
- Android Chrome 홈 화면 설치와 standalone 실행 호환성 확인
- 프론트엔드 이전 production deployment 수동 롤백 workflow
- 운영 API 노출 정책 강화: 운영 Swagger/OpenAPI 비활성화, Cloudflare rate limit 적용, 프론트 배포 도메인 기반 CORS 제한
- OpenAPI와 프론트 TypeScript 타입의 계약 자동화
- 외부 API fixture 기반 크롤링 전체 시나리오 테스트
- 프론트 핵심 사용자 흐름 E2E 테스트
- 아키텍처 규칙 자동 검사

## 최근 완료

### APPINTOSS-006 앱인토스 광고 SDK 초기화 보정

- 상태: DONE
- 브랜치: `codex/appintoss-006-ad-sdk-init`
- 완료일: 2026-09-09
- 결과: 광고 SDK 초기화를 앱 루트에서 한 번만 실행하도록 옮기고 준비 상태를 피드 슬롯에 전달했다. 초기화 실패·No Fill·렌더링 실패를 구분하며, 준비 전·실패 시에는 빈 광고 영역을 남기지 않는다. 출시 빌드에서 제외되는 dogfood 전용 Eruda 진단 콘솔과 상태 로그도 추가했다.
- 운영 검증: 공식 테스트 ID dogfood 번들 `20260907-16`에서 `sdk_ready`·`attach_started`·`rendered`와 실제 테스트 광고를 확인했다. 운영 광고 ID 단발 진단 번들 `20260907-17`은 `no_fill`을 반환했고, 디버그 코드를 제거한 운영 번들 `20260907-18`은 검토 승인 후 정식 출시했다.
- 운영 메모: `no_fill`은 SDK·광고 그룹 ID·부착 경로 오류가 아니라 해당 요청의 광고 재고 부족으로 판단한다. 실제 요청·수신·노출 지표는 `APPINTOSS-005`에서 콘솔 광고 분석으로 관찰한다.
- 검증: 앱인토스 lint·typecheck·단위 테스트 25건, `.ait` 빌드, `./dev/verify --quick`, staged Gitleaks를 통과했다.

### APPINTOSS-003 앱인토스 WebView 트렌드 탐색 연동

- 상태: DONE
- 브랜치: `codex/appintoss-003-webview-trend-data`
- 완료일: 2026-09-06
- 결과: 앱인토스 WebView를 Worker BFF 기반 실제 피드·랭킹·키워드 상세 탐색으로 교체하고, 공식 YouTube iframe 재생·내부 탐색·로딩·오류·빈 상태와 history 기반 뒤로 가기를 구현했다.
- 운영 검증: Worker BFF의 QR Origin CORS와 세 읽기 API를 확인했으며, 테스트 번들 `20260905-10`에서 iOS 토스 앱의 그래프 원형 마커·tap tooltip, 영상 닫기 후 스크롤 복귀를 확인했다.
- 검증: 앱인토스 lint·typecheck·단위 테스트 19건·`.ait` bundle build, `./dev/verify --quick`, staged Gitleaks를 통과했다.

### APPINTOSS-002 Cloudflare Worker BFF

- 상태: DONE
- 브랜치: `codex/appintoss-002-worker-bff`
- 완료일: 2026-09-03
- 결과: 앱인토스 전용 Cloudflare Worker BFF를 `app-api-trendzip.nadoran.com`에 배포하고, Worker 전용 Access Service Token·`Service Auth` 정책·CORS·allowlist·30초 캐시를 구성했다.
- 운영 검증: 운영·QR Origin의 세 허용 읽기 API `200`, preflight `204`, 비허용 Origin CORS 미반환, 비허용 메서드 `405`, 원본 API 직접 접근 `401`을 확인했다.
- 검증: Worker 타입 검사·단위 테스트 9건, Wrangler dry-run, 로컬 CORS 검증, `./dev/verify --quick`, Gitleaks를 통과했다.

### APPINTOSS-001 앱인토스 출시 준비

- 상태: DONE
- 브랜치: `codex/appintoss-001-launch-preparation`
- 완료일: 2026-08-31
- 결과: 앱인토스 SDK 3.x, 콘솔·CORS·Cloudflare Worker BFF·분석·심사 준비 로드맵을 문서화하고, `apps-in-toss/` 최소 WebView 프로젝트와 YouTube 공식 iframe 재생 화면을 구현했다.
- 운영 검증: 테스트 번들 `20260830-2`에서 iOS 토스 앱의 인라인 재생, 전체화면 `X` 복귀, 미니앱 뒤로 가기와 Safe Area를 확인했다. 심사 제출·정식 출시는 수행하지 않았다.
- 후속 메모: YouTube 공식 플레이어의 내장 `YouTube에서 보기` 동작은 심사 전 채널톡 허용 답변을 보관하고, Worker BFF는 `APPINTOSS-002`로 분리한다.
- 검증: 앱인토스 lint·build, `./dev/verify --quick`, 맥락 검사와 staged Gitleaks를 통과했다.

### MEDIA-005 운영 숏폼 렌더링 및 사람 승인 게이트

- 상태: DONE
- 브랜치: `codex/media-005-render-review-gate`
- 완료일: 2026-08-29
- 결과: 운영 manifest를 실제 Gemini TTS와 워터마크 없는 `1.3x` `PUBLIC_CANDIDATE` MP4로 렌더링하고, 파일 hash·영상 규격을 검증한 뒤 최신 아티팩트만 검수할 수 있는 등록·결정 게이트를 구현했다.
- 운영 검증: 사용자가 최신 공개 후보를 전체 재생 검수하고 명시적으로 승인한 뒤 YouTube에 수동 게시했다.
- 운영 메모: 첫 공개 후보의 운영 등록·승인·게시 검증이 끝났으므로 `MEDIA-006`은 별도 작업으로 만들지 않는다. 향후 자동 업로드와 영상 품질 개선은 장기 운영 메모로만 관리한다.
- 검증: 백엔드 렌더·검수 테스트 16건, 미디어 테스트 137건, TypeScript 검사, `./dev/verify --quick`, `./dev/check-context --strict`, Gitleaks를 통과했다.
