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

### MEDIA-009 숏폼 후보 재선정과 명시 선택

- 상태: REVIEW
- 브랜치: codex/media-009-shortform-candidate-selection
- 등록일: 2026-11-09
- 시작일: 2026-11-09
- 마지막 갱신: 2026-11-09
- 다음 행동: MEDIA-008·009 통합 결과를 리뷰한 뒤 develop 병합 여부를 결정한다. 새 초안 생성부터 출연진·대본 개선을 사용한다.

#### 목적

- 같은 최근 주제를 계속 선정해 `RECENT_TOPIC`으로 보류되는 운영 생성 명령을 개선한다.

#### 범위

- 최근 30일 활성 제작 이력과 canonical topicKey를 비교해 Gemini 호출 전에 후보를 제외한다.
- 후보 목록·제외 사유 조회와 `--keyword-id` 지정 생성, dry-run 동일 정책 적용을 지원한다.
- 후보가 없으면 외부 생성 호출·DRAFT 예약 없이 종료 코드 2로 보류하고 기존 manifest 경로를 보존한다.
- 상세 API 조회 동시 실행 수를 제한하고 일시적인 운영 API 읽기 실패만 한 번 재시도한다.
- 사용자 요청에 따라 MEDIA-008의 최종 출연진 보조 조사·작성 지침·fallback·이유 2~3개 렌더 계약을 현재 브랜치에 통합한다.

#### 제외 범위

- 30일 정책 우회, 자동 게시·승인, 운영 DB 변경, 실제 Gemini·TTS·DRAFT 예약 실행

#### 진행 상황

- clean 상태를 확인하고 develop에서 새 작업 브랜치를 생성했다.
- canonical topicKey와 기존 활성 상태 목록을 재사용해 최근 주제를 선정 전에 제외하고, 자동 생성·dry-run·후보 조회에 공통 적용했다.
- 루트 후보 조회 명령과 `--keyword-id` 두 인자 형식을 지원하며, 후보 소진·범위 밖 ID·최근 주제 지정 시 생성·예약 없이 종료 코드 2와 사유를 출력한다.
- 원본 후보 목록은 별도로 보존해 수동 선택 시에도 TEEN·TWENTY 관측과 기존 manifest 렌더 계약을 유지했다.
- 가짜 API를 주입한 CLI 프로세스 테스트와 쉘 회귀 테스트로 외부 생성·예약 호출 경계를 검증했다.
- 운영 생성 중 상세 조회의 15초 타임아웃 제보를 확인했다. 기존 최대 20개 동시 요청을 제한하고, 조회 실패를 후보 없음으로 오인하지 않게 보정했다.
- 상세 조회를 기본 3개(설정 1~10개)로 제한하고, GET 타임아웃·연결 오류·일시적 HTTP 실패만 1초 뒤 1회 재시도한다. POST는 자동 재시도하지 않고 최종 오류에 경로·시도 횟수를 포함한다.
- 실제 운영 읽기 검증: 목록 1회 1.46초 응답, 보정 후 상세 20건을 최대 동시 3개로 약 10.4초에 조회 완료했다(적격 후보 18개). 당시 서버 내부 지연 원인은 로그 없이 확정하지 않는다.
- MEDIA-008 브랜치를 병합해 선정 후 출연진 조사·Brief·작성기 연결을 복원하고 후보 사전 제외·ID 지정·제한 병렬 조회·읽기 재시도를 유지했다.
- 출연진 조사·작성 프롬프트·검증·composer·렌더 계약은 MEDIA-008 최종 코드와 동일함을 확인했고, MEDIA-009의 후보 제외·상세 조회·API 클라이언트·설정·루트 생성 쉘은 이전 커밋과 동일하게 유지했다.
- ID 지정 작품의 양 세대 관측·출연진 반영·이유 3개 렌더 입력, 작성기 실패 시 출연진 fallback, 반복 dry-run 조사와 최근 주제 보류 시 조사 미호출을 가짜 API로 검증했다.

#### 완료 조건

- 최근 주제는 선정기 입력에서 빠지고 남은 후보 중에서만 자동·명시 선택한다.
- 후보 소진·잘못된 ID는 생성 호출 전에 진단하며, 기존 manifest 생성 경로와 최종 중복 검사를 유지한다.
- 후보 판정·runner·CLI·쉘 회귀 검증과 타입 검사·빠른 통합 검증을 통과한다.
- 동시 상세 조회 제한·실패 시 추가 조회 중단·읽기 재시도 상한·쓰기 비재시도를 검증하고 운영 후보 읽기를 확인한다.
- 최근 주제 보류 시 출연진 조사도 호출하지 않고, 적격 작품 후보는 작성기와 fallback 모두 출연진을 반영한다.

#### 관련 코드

- `media/scripts/operational-draft-runner.mjs`
- `media/scripts/duplicate-policy.mjs`
- `media/scripts/candidate-collector.mjs`
- `media/scripts/trendzip-api.mjs`
- `scripts/ops/generate-shortform.sh`

#### 검증

- 상태: PASS
- 통합 후 `./dev/verify --quick` 통과: media 타입·178건 테스트, backend ktlint, frontend lint·타입, 앱인토스 lint·타입·25건 테스트, Worker 타입·11건 테스트
- `./dev/check-context`, diff whitespace 검사와 `./dev/check-secrets --staged` 통과
- 실제 Gemini·Google Search·TTS·운영 DRAFT 예약·렌더링과 DB 전체 검증은 실행하지 않았다. 통합 동작은 가짜 API·작성 결과와 실제 렌더 입력 변환으로 검증했다.

#### 인계 메모

- 외부 생성 비용과 중복 정책 경계가 있는 작업이므로 사용자 실습 없이 테스트까지 완성한다.
- MEDIA-008을 현재 작업 브랜치에 통합하며 develop에는 아직 병합하지 않았다.
- 새로 준비하는 초안부터 개선이 적용된다. 이미 예약된 manifest·완료 렌더는 덮어쓰지 않는다.
- 후보 범위는 기존 세대별 상위 10개(설정으로 최대 20개)와 72시간 현재성·근거 조건을 유지한다. 후보가 없으면 보류하고, 정책 예외·강제 생성은 지원하지 않는다.

### MEDIA-008 작품형 숏폼 출연진 보조 조사

- 상태: REVIEW
- 브랜치: codex/media-008-work-cast-context
- 등록일: 2026-09-09
- 시작일: 2026-09-09
- 마지막 갱신: 2026-11-09
- 다음 행동: MEDIA-009에 통합한 출연진·작성기·렌더 계약을 함께 리뷰하고 develop 병합 여부를 결정한다.

#### 목적

- 작품·드라마·영화·시리즈 키워드의 숏폼이 작품명만 반복하지 않고, 확인 가능한 경우 출연 배우 최소 한 명을 자연스럽게 소개한다.

#### 범위

- 이전의 후보 제외·강제 영상 메타데이터 출연진 근거 검증을 철회한다.
- Gemini Google Search grounding으로 작품별 출연진을 최대 3명 보조 조사하고, 이름을 작성기·결정적 fallback에 전달한다. 연결된 grounding 출처 제목·URL은 함께 저장한다.
- 출처 연결이 없는 이름은 `CAST_RESEARCH_UNGROUNDED` 경고와 함께 Brief·예약 manifest에 저장하고, 작성기와 결정적 fallback이 summary·overview에 배우 한 명 이상을 넣도록 한다.
- 검색 장애·빈 결과는 초안 생성과 DRAFT 예약을 막지 않고 사람 검수 경고로 남긴다.

#### 제외 범위

- 출연진을 영상 fact card로 바꾸기, 검색 출처를 영상 화면에 표시하기, 후보 자동 제외·운영 API 스키마 변경
- 실제 Gemini 호출·DRAFT 예약·TTS·렌더링 실행

#### 진행 상황

- 후보 제외와 hard failure를 만들었던 두 커밋을 revert했다.
- Google Search grounding 보조 조사, Brief 출처 보존, 작성기·결정적 fallback 반영과 비차단 경고를 구현했다.
- 실제 DRAFT 예약·TTS·렌더링은 비용과 운영 상태 변경을 피하기 위해 실행하지 않았다.
- 2026-09-09 실제 DRAFT #8에서 작성기의 유효한 3개 이유가 렌더 입력의 이전 2개 고정 검증에 막힌 것을 확인했다. 렌더 경로를 작성 계약(2~3개)에 맞춘다.
- 렌더 입력 검증과 TypeScript props를 2~3개 계약으로 맞췄고, 실패했던 DRAFT #8 manifest가 3개 이유로 다시 검증되는 것을 확인했다.
- 실제 스캔들 평가에서 Gemini는 손예진·지창욱·나나를 반환했지만 `groundingMetadata`를 보내지 않아 기존 필터가 이름을 모두 버리는 것을 확인했다. 출처 유무는 검수 경고로 분리한다.
- 수정 뒤 스캔들 후보만 사용한 실제 Gemini 무예약 평가에서 세 배우가 `summary`·`overview`에 반영되고 `CAST_RESEARCH_UNGROUNDED` 경고가 남는 것을 확인했다.
- 2026-11-09 사용자 요청으로 MEDIA-009 브랜치에 통합했다. 최근 주제 사전 제외·ID 지정·제한 병렬 조회·읽기 재시도와 함께 검증한다.

#### 완료 조건

- 작품 후보의 출연진 보조 조사 결과는 최종 초안과 manifest Brief에 반영되고, 비작품 후보·빈 결과·검색 오류는 기존 생성 흐름을 중단하지 않는다.
- 검색 도구 요청, 출처 연결·미연결 결과, 작성기/결정적 fallback과 비차단 경고를 단위 테스트로 검증한다.
- 작성기가 허용하는 2~3개 이유가 기존·신규 DRAFT manifest에서 TTS·렌더 입력까지 통과한다.

#### 검증

- 상태: PASS
- `cd media && npm test` — 150건 통과
- `cd media && npm run typecheck` 통과
- 스캔들 TEEN `462`·TWENTY `465` 대상 실제 Gemini 무예약 평가: 손예진·지창욱·나나 반영, `CAST_RESEARCH_UNGROUNDED` 경고 확인
- 이전 DRAFT #8 manifest의 `loadOperationalRenderInput()` 재검증 통과(이유 3개)
- 위 기록은 원래 MEDIA-008의 검증 이력이며, 통합 후 최종 검증은 MEDIA-009 항목에 기록한다.

#### 관련 코드

- `media/scripts/gemini-cast-research.mjs`
- `media/scripts/operational-draft-runner.mjs`
- `media/scripts/editorial-brief.mjs`
- `media/scripts/gemini-editorial-writer.mjs`

#### 인계 메모

- Google Search grounding은 외부 Gemini 호출이므로 실제 운영 실행은 비용·DRAFT 예약을 수반할 수 있다. 사람 검수 전에 자동 실행하지 않는다.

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
