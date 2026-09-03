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

### APPINTOSS-002 Cloudflare Worker BFF

- 상태: IN_PROGRESS
- 브랜치: codex/appintoss-002-worker-bff
- 시작일: 2026-08-31
- 마지막 갱신: 2026-09-03
- 다음 행동: Cloudflare Zero Trust에서 원본 API Access 애플리케이션에 Worker 전용 Service Token을 포함한 `Service Auth` 정책을 추가·대조하고, Worker Secret을 같은 Client ID·Secret으로 다시 등록한 뒤 운영 `200` 응답을 재검증한다.

#### 목적

- 앱인토스 WebView가 보호된 Spring Boot API를 직접 호출하지 않도록 Cloudflare Worker BFF를 제공한다.
- 앱인토스에 필요한 공개 읽기 데이터만 최소 권한으로 중계하고, Cloudflare Access Secret을 Worker에만 격리한다.

#### 범위

- `GET /api/feed`, `GET /api/keywords`, `GET /api/keywords/{id}/explain`의 allowlist 프록시를 구현한다.
- `generation`, 키워드 ID, 메서드·경로·쿼리를 Worker에서 검증하고 비허용 요청은 upstream에 전달하지 않는다.
- Worker 전용 Cloudflare Access Service Token, 앱인토스 운영·QR Origin CORS, timeout·성공 응답 캐시와 안전한 오류 응답을 적용한다.
- `workers_dev = false`와 `app-api-trendzip.nadoran.com` Custom Domain 기준 배포·검증 절차를 문서화한다.

#### 제외 범위

- 앱인토스 피드·랭킹·키워드 상세 UI 이식과 SDK 행동 이벤트
- 로그인, 결제, 광고, 상태 변경 API, KV·Durable Object 기반 rate limit
- 기존 Vercel·Spring Boot API의 인증 구조 변경과 원본 API 직접 공개

#### 진행 상황

- `APPINTOSS-001`의 SDK 3.x 최소 WebView·YouTube iframe 실기기 검증이 `develop`에 병합됐다.
- YouTube 공식 iframe의 내장 외부 이동은 허용된다는 전제로 BFF 구현을 진행한다. 실제 채널톡 답변은 심사 제출 전 별도로 보관한다.
- `workers/appintoss-bff/`에 TypeScript Worker를 초기화했다. 경로·쿼리·메서드를 원본 호출 전에 검증하고, Worker가 만든 Access 헤더만 upstream에 전달한다.
- 운영·QR Origin CORS, 성공 응답 30초 Cache API, 8초 upstream timeout과 안전한 오류 응답을 구현하고 단위 테스트로 검증했다.
- `workers_dev = false`, `app-api-trendzip.nadoran.com` Custom Domain, `.dev.vars` 예시와 Secret 등록·배포·curl 검증 절차를 문서화했다.
- 운영 Worker를 배포하고 Access Service Token Secret을 등록했다. 토스 운영·QR Origin의 preflight, CORS, 비허용 Origin과 비허용 메서드 차단은 확인했다.
- Cloudflare Logs로 `redirect: "error"`가 Workers 런타임에서 지원되지 않아 upstream 요청 전에 `TypeError`를 발생시킨 원인을 확인했다. `redirect: "manual"`과 3xx 차단으로 보완해, 원본 API에 실제 요청이 도달하는 것을 확인했다.
- Worker Secret 이름 두 개가 등록된 상태에서 원본 API가 `401 Forbidden`을 반환한다. Worker 전용 Service Token이 원본 API의 Access 애플리케이션 `Service Auth` 정책에 없거나, 등록한 Client ID·Secret과 다른 상태로 판단된다.
- 저장소 빠른 검증과 Wrangler `deploy --dry-run`을 통과했고, GitHub Actions CI에도 Worker 의존성 설치·타입 검사·테스트를 연결했다.

#### 완료 조건

- 허용된 읽기 전용 경로와 입력만 Worker가 원본 API에 전달한다.
- Worker가 새 Cloudflare Access 헤더만 만들고 클라이언트 인증·쿠키 헤더를 전달하지 않는다.
- 운영·QR Origin CORS, 비허용 요청, timeout·오류와 캐시 정책을 자동 검증한다.
- Worker Secret, `.dev.vars`, `workers.dev` 비노출과 Custom Domain 운영 검증 절차가 문서화된다.

#### 관련 코드

- `backend/src/main/kotlin/com/mztrend/controller/FeedController.kt`
- `backend/src/main/kotlin/com/mztrend/controller/KeywordController.kt`
- `workers/appintoss-bff/src/index.ts`
- `workers/appintoss-bff/src/handler.ts`
- `docs/ops/appintoss-deployment.md`

#### 검증

- 상태: Worker 타입 검사·단위 테스트 9건, Wrangler `deploy --dry-run`, 더미 Secret 기반 `wrangler dev --local` CORS·입력 검증과 `./dev/verify --quick`을 통과했다. 운영 Worker 배포와 Secret 등록, 운영·QR Origin CORS 및 비허용 요청 차단을 확인했다. redirect 런타임 오류를 보완한 뒤에도 허용 GET은 Access `401`이므로 Service Auth 정책·토큰 대조가 남았다.
- `git diff --check`, staged Gitleaks 검사를 통과한다.
- 운영 배포 뒤 허용·비허용 Origin과 경로, `workers.dev` 비노출, Cloudflare Access로 보호된 원본 API 접근 경계를 확인한다.

#### 인계 메모

- Service Token·Secret·Custom Domain은 운영자 설정이며 소스·`.ait` 번들·Git에 넣지 않는다.
- 보안 경계 작업이므로 사용자 실습은 두지 않고 구현·테스트를 함께 완료한다.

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

### MEDIA-004 운영 후보 자동 선정 및 제작 이력 기반 초안 생성

- 상태: DONE
- 브랜치: develop
- 완료일: 2026-08-27
- 결과: 운영 키워드·제작 이력 수집, Gemini 근거 선택과 Brief 전용 문안 작성, 시스템 topicKey·eventKey, 30일 중복 정책과 원자적 `DRAFT` 예약을 연결했다.
- 운영 검증: 첫 `DRAFT(id=1)`와 manifest를 예약하고 PRIMARY 키워드 스냅샷·hash를 대조했으며, 결정적 재생에서 `EXACT_CONTENT`와 추가 예약 0회를 확인했다.
- 운영 메모: 일반 재실행에서 선택된 별도 후보 `id=2`는 `REJECTED`로 보존했고 첫 `DRAFT(id=1)`만 MEDIA-005 입력으로 유지한다.
- 검증: 미디어 테스트 111건, 타입 검사, 백엔드 ktlint, 프론트 lint·타입 검사, 저장소 빠른 검증과 Gitleaks를 통과했다.

### MEDIA-003 숏폼 선정·편집·발행 정책 설계

- 상태: DONE
- 브랜치: develop
- 완료일: 2026-08-21
- 결과: YouTube 공식 정책과 Trendzip 내부 상한을 구분하고, 후보 선정·중복 방지·편집 순환·4주 파일럿·사람 검수·사후 중단 정책을 정의했다.
- 정책 리뷰: Trendzip 자체 순위와 데이터로 구분하기 어려운 세대 차이를 독립 편집 형식에서 제외하고, 키워드 맥락과 사건 흐름 설명으로 교체했다.
- 후속 메모: MEDIA-004는 정책의 `topicKey`, `eventKey`, 근거, 편집 형식과 판정을 운영 후보·제작 초안에 연결한다.
- 검증: YouTube 공식 정책 출처를 재확인했고, 미디어 테스트 28건과 `./dev/verify --quick`, `./dev/check-context`, Gitleaks를 통과했다.

### MEDIA-002 TTS 및 오디오 동기화 기술 스파이크

- 상태: DONE
- 브랜치: develop
- 완료일: 2026-08-20
- 결과: Gemini TTS 장면별 WAV, 대본 hash 기반 audio manifest, 실제 음성 길이 기반 Remotion timeline과 48.384초 H.264·AAC narrated MP4 생성 경로를 구현했다.
- 실습 결과: 사용자가 음성 밀리초를 프레임으로 올림하고 장면 여백·최소 길이·연속 시작 시점과 전체 길이를 계산하는 timeline 로직을 구현해 정상·경계·실패 테스트를 통과했다.
- 품질 검수: 실제 Gemini 음성의 한국어 발음, 음량, 장면 전환과 자막 동기화를 최종 MP4와 대표 장면 다섯 장에서 확인하고 기술 검증용 결과물로 승인했다.
- 후속 메모: TTS API는 로컬 명시적 명령에서만 호출하고 생성 음성과 manifest는 Git에 포함하지 않는다. 사람 승인 게이트는 실제 게시 파이프라인 작업에서 구현한다.
- 검증: 미디어 테스트 28건, TypeScript 검사, 실제 Gemini TTS 생성, H.264·AAC 출력 규격, 대표 장면 렌더, 저장소 빠른 검증과 Gitleaks를 통과했다.
