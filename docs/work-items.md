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

### APPINTOSS-003 앱인토스 WebView 트렌드 탐색 연동

- 상태: IN_PROGRESS
- 브랜치: codex/appintoss-003-webview-trend-data
- 시작일: 2026-09-03
- 마지막 갱신: 2026-09-05
- 다음 행동: QR 실기기에서 추세 그래프 마커의 원형 렌더링과 marker tap tooltip의 날짜·순위 표시를 확인한다.

#### 목적

- 정적 YouTube iframe 검증 화면을 실제 Trendzip 피드·랭킹·키워드 상세 탐색이 가능한 앱인토스 WebView로 교체한다.
- 모든 데이터 요청을 `app-api-trendzip.nadoran.com` Worker BFF로 제한하고, Access 자격증명과 원본 API 주소를 앱 번들에 포함하지 않는다.

#### 범위

- Vite 공개 환경변수와 로컬 `.env.local` 예시를 추가해 production Worker BFF와 로컬 `wrangler dev`를 분리한다.
- API 공통 wrapper, 피드·키워드 목록·키워드 상세 타입과 BFF client를 앱인토스 프로젝트 안에 정의하고, 네트워크·HTTP·응답 형식 오류를 일관된 화면 상태로 변환한다.
- 10대·20대 전환 피드, 키워드 랭킹, 키워드 설명 상세와 관련 영상 목록을 구현하고, 카드·랭킹 행·관련 키워드의 내부 탐색 상태를 연결한다.
- 영상 선택은 검증된 YouTube ID로 공식 iframe 재생 화면을 열며, 앱 코드에서 외부 브라우저·YouTube 앱을 직접 열지 않는다.
- 로딩·오류·빈 결과·재시도 상태, WebView 뒤로 가기와 브라우저 history를 구현하고 AIT Devtools·QR 실기기에서 확인한다.
- 앱인토스 lint·typecheck·bundle build를 루트 검증과 CI에 포함할지 현재 검증 흐름을 기준으로 결정한다.

#### 제외 범위

- 로그인, 결제, 광고, 푸시, Toss SDK 행동 분석과 서버 상태 변경 API
- Worker BFF의 허용 경로·Access 정책·캐시 정책 변경
- 공개 웹 Next.js 화면의 리팩터링과 앱인토스 정식 심사·출시

#### 디자인 기준

- 상태: CONFIRMED
- `design/feed.jsx`
- `design/trend.jsx`
- `design/keyword.jsx`
- `apps-in-toss/docs/design-guide.md`

#### 사용자 실습

- 없음: 이번 작업은 사용자의 요청에 따라 오류 상태 변환을 포함한 전체 구현을 Codex가 완료한다.

#### 완료 조건

- 앱인토스 번들에 Secret·원본 API URL이 없고 세 읽기 API를 Worker BFF로만 호출한다.
- 피드·랭킹·상세의 정상, 로딩, 빈 결과, 오류, 재시도와 뒤로 가기 흐름이 동작한다.
- 선택한 영상은 앱 내부 공식 YouTube iframe에서 재생하며 외부 이동 API를 호출하지 않는다.
- AIT Devtools, QR 실기기, lint·typecheck·bundle build와 Worker 운영 CORS를 검증한다.

#### 관련 코드

- `apps-in-toss/src/App.tsx`
- `apps-in-toss/src/App.css`
- `apps-in-toss/src/main.tsx`
- `workers/appintoss-bff/src/handler.ts`
- `design/feed.jsx`
- `design/trend.jsx`
- `design/keyword.jsx`

#### 진행 상황

- 앱인토스 전용 API 타입·BFF client·사용자용 오류 변환과 단위 테스트를 추가했다. client는 `VITE_APPINTOSS_BFF_URL`만 사용하고 `CF-Access-*` 자격증명을 전송하지 않는다.
- 정적 iframe 확인 화면을 10대·20대 피드, 키워드 랭킹, 키워드 상세, 관련 영상·키워드와 공식 YouTube iframe 재생 화면으로 교체했다.
- hash와 `history.pushState`를 사용해 피드·랭킹·상세·플레이어 이동과 브라우저 뒤로 가기를 연결했고, 플레이어 닫기는 history로 직전 콘텐츠 화면에 복귀한다.
- 앱인토스 lint·typecheck·test·bundle build를 루트 `dev/verify`와 GitHub Actions CI에 포함했다.
- 로컬 mock BFF와 AIT Devtools의 390px 화면에서 피드·랭킹·상세·플레이어 진입·닫기 복귀를 확인했다.
- 실제 QR 요청 Origin이 `https://trendzip.private-apps.tossmini.com`임을 Worker tail로 확인했다. 허용 목록에 추가해 Worker를 재배포했고, 해당 Origin에서 키워드 API `200`과 정확한 CORS 헤더를 확인했다.
- 플레이어 닫기 시 iframe을 먼저 분리하고 두 번의 animation frame 뒤에 기존 history 복귀를 호출하도록 보정했다. 중복 닫기 입력을 막고 scheduler의 실행·취소 순서를 단위 테스트로 검증했다.
- route와 `scrollY`를 함께 history entry로 저장하고, `popstate`의 동기 `scrollTo`를 제거했다. 이전 화면은 React commit 뒤 animation frame에서 저장 위치로 복원하며, 브라우저 자동 복원은 `manual`로 전환해 충돌을 막는다. 구형 history route state·hash URL fallback과 scroll scheduler를 단위 테스트로 검증했다.
- 플레이어 전환 중에도 기존 콘텐츠 화면을 유지하고 fixed overlay만 교체하도록 변경했다. 스크롤 저장은 `window`와 문서 scroll root를 함께 확인하며, 플레이어 복귀 때 실제 위치가 iOS의 지연 reset으로 달라진 경우에만 240ms 내 한 번 재보정한다.
- `preserveAspectRatio="none"`을 유지한 채 추세선의 원형 점을 non-scaling stroke 기반 이중 마커로 교체했다. 비균등 SVG 확대에서도 마커가 타원형으로 왜곡되지 않도록 한 변경이며, QR 실기기 시각 검증이 남아 있다.
- 그래프 아래의 순위·날짜 목록을 제거하고, 포인터 X 좌표에서 가장 가까운 마커를 선택해 HTML 툴팁으로 전체 날짜와 순위를 보여주도록 변경했다. hover·tap과 키보드 방향키를 지원하며, 점이 많아도 marker hit area가 겹치지 않는다.

#### 검증

- 상태: PASS
- `apps-in-toss`: `npm run lint`, `npm run typecheck`, `npm test` 6건·19 tests, `npm run build` 통과
- 저장소: `./dev/verify --quick` 통과
- 디자인 검증: PASS (로컬 mock BFF, AIT Devtools 390px 피드·랭킹·상세·플레이어 전환)
- 부분 확인: `.ait` 업로드·테스트 푸시와 QR 실기기 Worker 요청 도달, 실기기 Origin CORS 응답까지 확인
- 자동 검증: `apps-in-toss` lint·typecheck·test 19건·`.ait` bundle build 통과
- 테스트 푸시: `20260905-5` (`01a06f6e-8668-7fbb-822e-39b4d25d89c4`) 콘솔 컴파일과 테스트 푸시 완료
- 테스트 푸시: `20260905-6` (`01a07019-746e-726e-9125-6bce2494100e`) 콘솔 컴파일과 테스트 푸시, QR 실기기에서 플레이어 닫기 뒤 스크롤 복귀 정상 동작을 확인
- 테스트 푸시: `20260905-7` (`01a0707e-dc34-735f-9bda-72ec298610e4`) 콘솔 컴파일과 테스트 푸시 완료. 키워드 상세 그래프 마커의 원형 렌더링 검증 대상
- 테스트 푸시: `20260905-10` (`01a0709d-ad09-7110-ad10-b4a2a357e260`) 콘솔 컴파일과 테스트 푸시 완료. 그래프 마커 원형과 tooltip hover·tap 검증 대상
- 실기기 검증: 재생 중 닫기 뒤 간헐적 흰 화면이 재현되지 않았고, 피드 스크롤 위치가 기존 위치로 정상 복귀함
- 미확인: 새 `.ait` 번들에서 키워드 상세 추세 그래프의 점이 모바일 WebView에서 원형으로 렌더링되고, 마커 tap으로 날짜·순위 tooltip이 정상 표시되는지

#### 인계 메모

- Worker BFF의 허용 Origin은 실제 QR 요청 `https://trendzip.private-apps.tossmini.com`을 포함하도록 운영 재배포했다. SDK 공지의 `private-web.tossmini.com`도 함께 유지하며, 이후 QR 환경이 바뀌면 Worker tail의 실제 Origin을 우선 확인한다.
- headless Chrome에서는 외부 YouTube iframe이 `about:blank`로 남아 실제 재생을 확인할 수 없었다. 기존 정적 화면의 iOS 인라인 재생 검증 결과를 대체하지 않으므로 QR 실기기 검증이 필요하다.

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
