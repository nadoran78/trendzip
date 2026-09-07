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

### APPINTOSS-006 앱인토스 광고 SDK 초기화 보정

- 상태: IN_PROGRESS
- 브랜치: codex/appintoss-006-ad-sdk-init
- 등록일: 2026-09-07
- 시작일: 2026-09-07
- 마지막 갱신: 2026-09-07
- 다음 행동: 출시 후보 `20260907-18`의 검토 요청을 제출하고, 승인 뒤 실제 출시와 분석 지표 관찰을 진행한다.

#### 목적

- 운영 광고 미노출 시 SDK 초기화 실패, No Fill, 배너 렌더링 실패를 구분하고 공식 초기화·컨테이너 규격을 따른다.

#### 범위

- 앱 루트에서 한 번만 실행되는 광고 SDK 초기화와 준비 상태 전달
- 피드 슬롯의 준비 완료 후 부착, 실패 원인별 진단, `width: 100%` 컨테이너 보정
- dogfood 번들에만 포함되는 실기기 Eruda 콘솔과 광고 SDK 상태 진단
- 단위 테스트와 테스트 ID QR 회귀 검증 절차

#### 제외 범위

- 광고 그룹 추가·변경, 운영 광고 ID QR 테스트, 자동 갱신·클릭 유도·광고 배치 확대
- 운영 광고 수요 또는 No Fill 자체를 코드로 강제 해결하는 작업

#### 완료 조건

- SDK 초기화는 앱 수명 동안 한 번만 실행되고, 준비 완료 전에는 배너를 부착하지 않는다.
- 초기화 실패·No Fill·렌더링 실패가 서로 다른 진단으로 구분되고, 사용자 화면에는 빈 공간이 남지 않는다.
- 앱인토스 lint·typecheck·단위 테스트와 테스트 ID QR 회귀 검증 절차가 통과한다.

#### 진행 상황

- 앱 루트 초기화와 준비 상태 전달, 피드 슬롯의 준비 완료 후 부착, 실패 원인별 진단, 광고 컨테이너 `width: 100%` 보정을 구현했다.
- 앱인토스 lint·typecheck·단위 테스트 24건과 `.ait` 빌드는 통과했다. 공식 테스트 ID 번들 `20260907-13`(`01a07a48-5552-7e65-9710-0b41182366b9`)은 `CREATED`, `isTested=true`, SDK `3.1.1` 상태이며 실기기에서 단일 광고 노출과 피드 회귀를 확인했다.
- 운영 광고 ID를 포함한 번들 `20260907-14`(`01a07a70-6287-7d20-97be-4c65375393bf`)는 `CREATED`, SDK `3.1.1` 상태로 업로드·컴파일을 마쳤다. 아직 테스트 푸시·검토 요청·출시는 하지 않았다.
- 출시 번들에 남지 않는 build-time gate와 dogfood 전용 Eruda 콘솔, 광고 SDK 상태 로그를 구현했다. 공식 테스트 ID를 포함한 dogfood 번들 `20260907-16`(`01a07a7c-dbe2-731f-9920-e0df194369fb`)은 `CREATED`, `isTested=true`, SDK `3.1.1` 상태다. 실기기에서 테스트 광고와 `sdk_ready`·`attach_started`·`rendered` 로그를 확인했다.
- `.env.production`의 운영 광고 ID만 포함한 dogfood 진단 번들 `20260907-17`(`01a07a84-89e1-7612-a82f-9d62b6c7d835`)은 `CREATED`, `isTested=true`, SDK `3.1.1` 상태다. 실기기 Eruda 콘솔에서 `no_fill`을 확인했으며, SDK 초기화·부착 실패가 아니라 해당 private 요청에 매칭되는 광고가 없다는 결과다. 검토·출시는 하지 않는다.
- 운영 광고 ID를 포함하고 디버그 코드를 제거한 출시 후보 `20260907-18`(`01a07a93-640b-7b5e-95b9-1fedaad01547`)은 `CREATED`, `isTested=true`, SDK `3.1.1` 상태다. 업로드·컴파일·테스트 푸시를 마쳤으며, 검토 요청과 출시는 아직 하지 않았다.

#### 관련 코드

- `apps-in-toss/src/App.tsx`
- `apps-in-toss/src/lib/toss-ads.ts`
- `apps-in-toss/src/components/feed-ad-slot.tsx`
- `apps-in-toss/src/screens/feed-screen.tsx`
- `docs/ops/appintoss-feed-advertising.md`

#### 검증

- 상태: IN_PROGRESS
- 자동 검증: 구현 후 앱인토스 lint·typecheck·단위 테스트와 `./dev/verify --quick`
- 운영 검증: 테스트 ID 번들 `20260907-13`의 QR 실기기 회귀 검증과 dogfood 디버그 번들 `20260907-16`의 Eruda 로그 확인을 마쳤다. 운영 광고 ID dogfood 진단 번들 `20260907-17`은 `no_fill`을 반환했다. 디버그 코드가 없는 출시 후보 `20260907-18`을 검토·출시하고 실제 광고 노출과 콘솔 분석 지표를 확인한다.

#### 인계 메모

- 이번 수정은 운영 광고 미노출의 진단 가능성을 높이는 보정이며, 광고 재고 부족이나 No Fill을 해결한다고 보장하지 않는다.
- 운영 `adGroupId`는 정식 출시 번들과 단발 진단 번들 `20260907-17`에만 사용하며, 일반 QR 기능 재검증에는 공식 테스트 ID를 사용한다.
- `RELEASE_CHANNEL=dogfood`일 때만 디버그 콘솔을 포함하므로 정식 출시에는 해당 변수를 주입하지 않는다.
- `20260907-17`은 예외적인 단발 진단용 private 후보이며, 광고 클릭·반복 새로고침·검토 요청·출시를 하지 않는다.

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

### MEDIA-004 운영 후보 자동 선정 및 제작 이력 기반 초안 생성

- 상태: DONE
- 브랜치: develop
- 완료일: 2026-08-27
- 결과: 운영 키워드·제작 이력 수집, Gemini 근거 선택과 Brief 전용 문안 작성, 시스템 topicKey·eventKey, 30일 중복 정책과 원자적 `DRAFT` 예약을 연결했다.
- 운영 검증: 첫 `DRAFT(id=1)`와 manifest를 예약하고 PRIMARY 키워드 스냅샷·hash를 대조했으며, 결정적 재생에서 `EXACT_CONTENT`와 추가 예약 0회를 확인했다.
- 운영 메모: 일반 재실행에서 선택된 별도 후보 `id=2`는 `REJECTED`로 보존했고 첫 `DRAFT(id=1)`만 MEDIA-005 입력으로 유지한다.
- 검증: 미디어 테스트 111건, 타입 검사, 백엔드 ktlint, 프론트 lint·타입 검사, 저장소 빠른 검증과 Gitleaks를 통과했다.
