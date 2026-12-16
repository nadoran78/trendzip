# 프로젝트 현재 상태

- 마지막 갱신: 2026-12-16
- 현재 단계: 핵심 사용자 흐름 공개 배포 및 채널 확장 준비
- 현재 집중 영역: 앱인토스 심사 제출 요건과 운영자 설정 확정

## 한 줄 상태

백엔드의 트렌드 수집·저장·조회 API와 주요 화면이 공개됐고 Vercel Analytics와 GA4/GTM 운영 검증을 완료했다. 첫 승인 쇼츠를 YouTube에 수동 게시했으며, 앱인토스 WebView를 Worker BFF 기반 실제 피드·랭킹·키워드 상세에 연결하고 QR 실기기 검증까지 마쳤다. 다음 단계는 심사 제출 요건과 운영자 설정 확정이다.

## 구현 현황

### 백엔드

- 구현됨: YouTube 인기 영상 기반 후보 수집과 Gemini 키워드 추출
- 구현됨: 후보 근거 영상 검증, 범용어 제거, 전체 작품명 우선 처리와 동일 영상 근거 기반 관련 키워드 판정
- 구현됨: 네이버 DataLab 기반 TEEN/TWENTY 트렌드 점수 산정
- 구현됨: 키워드별 영상 수집, 피드 큐레이션, 관련 키워드 구성
- 구현됨: Gemini 키워드 설명 생성과 갱신 정책
- 구현됨: PostgreSQL/Flyway/JPA/jOOQ 기반 저장 및 조회
- 구현됨: 피드, 키워드 목록, 키워드 설명 상세, 헬스체크 API
- 구현됨: 외부 API 클라이언트와 크롤링 주요 정책에 대한 테스트

### 프론트엔드

- 구현됨: Next.js App Router, TypeScript, Tailwind CSS 기반 설정
- 구현됨: 확정 시안 기반 랜딩 페이지와 10대/20대 선택 경로
- 구현됨: 공통 API wrapper 타입, API client, 피드·키워드 API 함수
- 구현됨: 실제 피드 API 기반 세대 전환, 티커, 섹션형 영상 카드, 로딩·오류·빈 결과 화면
- 구현됨: 최신 완료 크롤링 결과 기반 트렌드 키워드 순위와 변동, 로딩·오류·빈 결과 화면
- 구현됨: 키워드 설명, 검색 관심도 그래프, 관련 영상과 관련 키워드를 제공하는 상세 화면
- 구현됨: 피드 키워드 태그와 랭킹 행에서 상세 화면으로 이어지는 탐색 경로
- 구현됨: 서버 전용 API 환경변수와 Node.js 24 기반 Vercel 공개 배포
- 구현됨: Vercel 서버의 운영 API 요청에 Cloudflare Access Service Token 헤더를 추가하는 서비스 인증 설정
- 구현됨: 페이지별 SEO metadata와 canonical URL, Open Graph·Twitter 공유 이미지, robots와 동적 sitemap
- 구현됨: Web App Manifest, 일반·maskable·Apple 아이콘, Serwist 서비스 워커와 오프라인 fallback
- 검증됨: 운영 iOS Safari 홈 화면 추가
- 구현·검증됨: Vercel Web Analytics 기반 production 방문자·페이지 조회·방문 경로 수집
- 구현됨: GTM 루트 연결, Consent Mode v2 기본 거부·선택 저장·철회 UI와 개인정보 및 분석 안내
- 구현됨: 세대 선택·변경, YouTube 이동, 키워드 상세 조회와 관련 키워드 이동의 타입 안전 Data Layer 이벤트
- 구현·검증됨: GA4/GTM 운영 태그와 Consent Mode v2를 게시하고 Realtime·DebugView·Tag Assistant에서 페이지 조회, 주요 행동 이벤트와 동의 변경을 확인함
- 미구현: Android Chrome 홈 화면 설치 확인과 프론트엔드 자동 테스트

### 앱인토스

- 구현됨: `apps-in-toss/` 독립 React/Vite WebView SDK `3.1.1` 프로젝트, AIT Devtools 연결과 `.ait` 번들 생성
- 구현됨: Worker BFF 공개 URL만 사용하는 API client, 피드·키워드 목록·키워드 상세 계약, 네트워크·HTTP·응답 오류의 공통 재시도 상태
- 구현됨: 10대·20대 피드, 키워드 랭킹·상세, 관련 영상·키워드, hash·browser history 기반 내부 탐색과 공식 YouTube iframe 재생 화면
- 검증됨: 테스트 번들 `20260830-2`에서 `webView.allowsInlineMediaPlayback=true` 적용 뒤 iOS 토스 앱의 인라인 재생, 전체화면 `X` 복귀, 미니앱 뒤로 가기와 Safe Area를 확인했다.
- 로컬 검증됨: mock BFF와 AIT Devtools 390px 화면에서 피드·랭킹·상세·플레이어 진입·닫기 복귀 및 콘솔 오류 없음을 확인했다.
- 구현·운영 검증됨: 2026-08-25 앱인토스 SDK Origin 전환에 맞춰 Worker CORS 허용 목록을 정식 서비스 `https://trendzip.apps.tossmini.com`과 QR 테스트 `https://trendzip.private-apps.tossmini.com`으로 제한했다. 이전 `web.tossmini.com` 계열 Origin은 허용하지 않는다.
- 구현·운영 출시됨: 앱인토스 영상 피드의 네 번째 카드 뒤에만 이미지 강조형 배너 광고를 붙이는 SDK 어댑터·안전한 미노출·cleanup 처리를 추가했다. QR 실기기에서는 공식 테스트 ID로 동작을 확인했고, 운영 광고가 표시되지 않는 원인을 구분하기 위해 SDK 초기화를 앱 루트로 옮기고 초기화 실패·No Fill·렌더링 실패를 분리 진단하도록 보정했다. dogfood 디버그 번들 `20260907-16`에서 Eruda 콘솔의 `sdk_ready`·`attach_started`·`rendered`를 확인해 SDK 초기화와 광고 렌더링 경로가 정상임을 검증했고, 운영 광고 ID를 포함한 단발 private 진단 번들 `20260907-17`에서는 `no_fill`을 확인했다. SDK·광고그룹 ID·부착 경로가 아니라 해당 요청에 매칭되는 광고 재고가 없는 상태로 판단한다. 운영 광고 ID를 포함하고 디버그 코드를 제거한 번들 `20260907-18`은 검토 승인 후 정식 출시했다. 실제 광고 요청·수신·노출은 콘솔 분석 지표로 계속 관찰한다.
- 구현됨: YouTube 재생 중 앱 우측 닫기 버튼을 누를 때 iframe을 먼저 제거하고 두 번의 animation frame 뒤에 history 복귀하도록 보정했다. 앱 라우트와 스크롤 위치를 history entry로 함께 저장하고, `popstate`의 동기 스크롤 이동 대신 화면 commit 뒤 animation frame에서 복원하도록 변경했다. iOS WebView의 영상 합성 레이어와 스크롤 이동이 이전 화면 재합성을 누락시키는 현상을 줄이기 위한 처리다.
- 구현됨: 플레이어를 열어도 피드·랭킹·상세 콘텐츠를 unmount하지 않고 fixed overlay로 덮는다. 따라서 복귀 시 비동기 피드 로딩 화면에 저장 스크롤이 잘리는 조건을 제거했다. 실제 문서 스크롤 루트를 함께 읽고, 플레이어 복귀에만 iOS WebView의 지연된 top 초기화가 감지될 때 240ms 안에 한 번 재보정한다.
- 검증됨: QR 실기기 테스트 번들 `20260905-6`에서 플레이어 닫기 뒤 간헐적 흰 화면이 재현되지 않았고, 피드 스크롤 위치가 기존 위치로 정상 복귀했다.
- 구현·검증됨: 앱인토스 키워드 상세 SVG 그래프의 마커를 non-scaling stroke 기반 이중 마커로 바꾸고, 그래프 아래의 순위·날짜 목록을 가장 가까운 마커 선택 tooltip으로 교체했다. `preserveAspectRatio="none"`의 비균등 확대에도 점이 원형을 유지하며, HTML tooltip은 hover·tap·키보드로 날짜와 순위를 보여준다. 테스트 번들 `20260905-10`의 QR 실기기에서 원형 렌더링과 marker tap 동작을 확인했다.
- 확인 필요: YouTube 공식 iframe의 내장 `YouTube에서 보기` 동작은 앱 코드의 외부 이동이 아니지만 YouTube 앱을 열 수 있다. 첫 심사 전 앱인토스 채널톡으로 심사 허용 여부를 확인한다.

### 콘텐츠 유통

- 구현·검증됨: 운영 데이터와 분리한 고정 fixture, Remotion 기반 9:16 무음 샘플과 ffprobe 출력 규격 검사
- 구현·검증됨: 실제 Node 날짜 검증과 React 근거 카드 사용자 실습, 대표 장면과 최종 MP4 전체 재생 검수
- 구현·검증됨: 실제 Gemini 장면별 한국어 TTS, audio manifest, 음성 길이 기반 Remotion timeline과 48.384초 H.264·AAC 영상 합성 경로
- 검증됨: 실제 Gemini 음성의 한국어 발음, 음량, 장면 전환과 장면별 자막 동기화 수동 검수
- 설계됨: YouTube 공식 정책과 분리된 Trendzip 숏폼 선정·반복 방지·편집 순환·발행·사람 검수 정책
- 구현·운영 검증됨: Gemini 근거 선택, 결정적 fact card, 시스템 topicKey·eventKey와 출처 검토 경고를 포함하는 기존 manifest·dry-run v3 파이프라인
- 구현됨: 영상 설명·태그·채널 ID를 제공하는 운영 근거 API, 사건·근거 역할 선택 계약과 Editorial Brief 기반 2단계 생성 구조
- 구현됨: 편집 형식 최소 근거 판정, Brief 전용 Gemini 작성, 결과 검증·1회 보정과 결정적 composer fallback을 포함하는 manifest·dry-run v4
- 구현·로컬 검증됨: 작품·드라마·영화·시리즈 후보에 한해 Google Search grounding 출연진 보조 조사를 수행하고, 연결된 출처 제목·URL은 Brief·manifest에 보존한다. 출처 연결이 없는 이름도 문안에 사용하되 검수 경고로 구분하며, 조사 실패나 빈 결과는 후보 제외·초안 실패 대신 검수 경고로 처리한다.
- 통합됨: MEDIA-008의 출연진·대본 개선과 MEDIA-009의 후보 사전 제외·ID 지정·상세 조회 타임아웃 보정. 최근 주제 검사 통과 후에만 출연진을 조사하고 작성기·fallback·2~3개 이유 렌더 계약까지 연결한다.
- develop 반영: 2026-12-16 MEDIA-008·009 통합 작업을 병합했다. 현재 생성 스크립트에서 출연진 조사·대본 개선과 최근 주제 제외·조회 타임아웃 보정을 함께 사용한다.
- 구현·운영 검증됨: 근거 없는 관련 키워드 제거, 감정 반응 단정 보정과 정상 결과의 중간 산출물 중복을 제거한 dry-run 보고서 v5
- 검증됨: 실제 후보 3회 생성에서 키워드·topicKey·eventKey 일관성, writer 첫 호출 성공과 fallback 0건
- 구현·운영 검증됨: 첫 `DRAFT(id=1)` 예약, PRIMARY 키워드 스냅샷 저장과 manifest hash 대조, 저장 manifest 재생 기반 `EXACT_CONTENT` 차단
- 구현·로컬 검증됨: 운영 manifest 입력 변환, 실제 Gemini 장면별 TTS, 격리된 렌더 실행, 1080x1920·30fps H.264·AAC MP4, 대표 장면과 전체 파일 hash 기반 render manifest
- 구현됨: 렌더 아티팩트·사람 결정 이력, 최신 아티팩트 승인 불변식, 보호된 등록·검수 API와 명시적 운영 CLI
- 구현됨: 새 DRAFT 준비·TTS·워터마크 없는 `PUBLIC_CANDIDATE` 렌더를 묶은 생성 스크립트와 사람 확인 뒤 등록·검수를 재개 가능한 형태로 묶은 운영 스크립트
- 구현됨: 최근 30일 활성 주제를 Gemini 선정 전에 제외하는 공통 후보 검사, 생성 호출 없는 후보·제외 사유 조회와 `--keyword-id` 지정 생성·dry-run. 후보 소진·선택 불가 시 생성·예약 없이 종료 코드 2로 보류한다.
- 구현·운영 읽기 검증됨: 상세 API 기본 동시 조회 3개 제한, 일시적 운영 API GET 실패의 1회 재시도와 경로·시간 제한 진단. 운영 후보 상세 20건을 약 10.4초에 읽었으며, 생성·예약은 실행하지 않았다.
- 운영 배포됨: V8 migration과 렌더 아티팩트·검수 API
- 운영 검증됨: `1.3x` 첫 `PUBLIC_CANDIDATE` 렌더 아티팩트를 전체 재생 검수하고 승인한 뒤 YouTube에 수동 게시했다.
- 후속 메모: 사람 승인 이후 YouTube·SNS 쇼츠 업로드 자동화와 실제 게시 결과 기반 영상 품질 개선은 별도 작업으로 구체화한다.

### 인프라 및 배포

- 구현됨: 로컬 PostgreSQL과 Redis용 Docker Compose
- 구현됨: 백엔드 Docker 이미지와 운영 Compose 구성
- 구현됨: Gitleaks 검사 후 전체 통합 검증을 실행하는 GitHub Actions CI
- 구현됨: Vercel 프론트엔드 production 배포와 `trendzip.nadoran.com` 커스텀 도메인
- 구현됨: `main`에서 수동 실행하는 GitHub Actions 프론트엔드 production 배포와 Git 자동 배포 비활성화
- 구현됨: 특정 Vercel Service Token만 허용하는 Cloudflare Access 기반 운영 API 보호
- 일부 구현됨: 맥미니 수동 배포 절차는 있으나 자동 배포 workflow는 없음
- 구현·운영 검증됨: `APPINTOSS-002`의 앱인토스 전용 Cloudflare Worker BFF를 `app-api-trendzip.nadoran.com` Custom Domain에 배포하고, Worker 전용 Access Service Token과 원본 API의 `Service Auth` 정책을 연결했다. Vercel을 경유하지 않는 세 읽기 전용 API는 토스 운영·QR Origin에서 `200`을 반환하며, 비허용 Origin CORS 미반환·비허용 메서드 `405`·원본 API 직접 접근 `401`을 확인했다.
- 구현·QR 실기기 검증됨: `APPINTOSS-003`에서 앱인토스 WebView의 실제 피드·랭킹·키워드 상세 화면을 Worker BFF 호출로 연결했고, 영상 닫기 후 스크롤 복귀와 그래프 marker tap tooltip을 확인했다.
- 구현됨: 앱인토스 WebView의 lint·typecheck·test·bundle build를 루트 통합 검증과 GitHub Actions CI에 포함했다.

### 테스트 및 자동화

- 구현됨: 백엔드 ktlint와 Gradle 테스트
- 구현됨: 외부 API를 실제 호출하지 않는 mock 기반 client 테스트
- 구현됨: DB 없는 빠른 검사와 PostgreSQL·Flyway·jOOQ·전체 build를 포함하는 저장소 통합 검증 명령
- 구현됨: 전체 Git 이력과 staged 변경을 검사하는 Gitleaks 명령과 pre-commit 훅
- 구현됨: pull request와 `develop` push용 GitHub Actions CI
- 구현됨: 미디어 모듈 타입 검사와 fixture 테스트를 로컬 통합 검증 및 GitHub Actions CI에 포함
- 구현됨: 앱인토스 Worker의 타입 검사와 allowlist·CORS·Access 헤더·cache·timeout 단위 테스트를 로컬 통합 검증 및 GitHub Actions CI에 포함
- 구현됨: 앱인토스 WebView의 lint·typecheck·API client 테스트와 `.ait` bundle build를 로컬 통합 검증 및 GitHub Actions CI에 포함
- 미구현: OpenAPI와 프론트엔드 타입의 자동 계약 검증

### 문서화

- 구현됨: 서비스 소개, 실제 화면, 데이터 흐름, 아키텍처, 로컬 실행과 검증 절차를 제공하는 루트 README
- 구현됨: 프로젝트 상태, 비즈니스 흐름, 백엔드 컨벤션, Mac mini와 Vercel 프론트엔드 운영 문서

## 현재 가능한 사용자 흐름

1. 사용자가 `trendzip.nadoran.com`의 랜딩 페이지에 진입한다.
2. 10대 또는 20대 피드를 선택한다.
3. 선택한 세대의 피드 경로로 이동한다.
4. 해당 세대의 실제 YouTube 트렌드 피드를 탐색한다.
5. 피드 카드를 선택해 YouTube 영상을 새 탭에서 확인한다.
6. 같은 세대의 랭킹 화면으로 이동해 급상승 키워드와 순위 변화를 비교한다.
7. 피드의 키워드 태그 또는 랭킹 행을 선택해 상세 화면으로 이동한다.
8. 뜨는 이유, 검색 관심도 추이, 관련 영상과 관련 키워드를 확인한다.

## 주요 미완성 영역

1. 프론트 핵심 사용자 흐름 자동 테스트
2. OpenAPI와 프론트 TypeScript 타입의 계약 자동화
3. 실제 게시 결과를 바탕으로 쇼츠 영상 품질 개선 방향을 정리하고, 필요할 때 사람 승인 이후 업로드 자동화를 검토

활성 작업, 작업 브랜치와 우선순위는 [작업 목록](work-items.md)을 기준으로 한다.

## 알려진 문제와 제약

- 백엔드 DB 통합 테스트는 기본적으로 로컬 PostgreSQL의 `mztrend_test` 데이터베이스에 의존한다.
- API 계약이 Kotlin DTO, 루트 API 예시, 프론트 TypeScript 타입에 중복되어 있다.
- 프론트엔드에는 사용자 흐름을 검증하는 자동 테스트가 없다.
- `related_keyword_click`은 운영 검증 당시 관련 키워드가 표시된 표본이 없어 런타임 재확인이 남아 있다.
- 숏폼 샘플은 고정 fixture 기반 실제 TTS까지 검증했고 운영 후보 수집·30일 중복 판정·제작 이력 예약과 manifest 생성을 연결했다. 영상 설명·태그를 포함한 검증 근거로 Brief를 만들고 별도 Gemini가 문안을 작성하는 2단계 구조를 실제 운영 후보로 검증했으며 첫 운영 `DRAFT(id=1)`를 후속 렌더링 입력으로 유지한다.
- 일반 초안 생성 재실행은 다른 후보를 선택할 수 있다. 테스트 과정의 별도 후보 `id=2`는 `REJECTED`로 보존했고, 동일 초안 중복 검증은 저장 manifest의 결정적 재생으로 수행했다.
- 첫 운영 워터마크 포함 검수본은 로컬에서 생성·자동 검증했고 운영 DB에도 V8 migration을 배포했다. 이 결과물은 공개·등록 대상으로 사용하지 않는다. 기존 WAV를 재사용해 내부 표기가 없는 `1.0x` `PUBLIC_CANDIDATE` 렌더(`2026-08-29T05-49-36-784Z-public`, artifact hash `81cb6f7ff9294674fd286ace6872e3d4926e01efb0ee118c667823e8da44f435`)를 만들었고, 파일 hash·영상 규격을 확인했다. 이 아티팩트는 속도 정책 변경으로 등록하지 않는다. 현재 공개 후보는 기존 WAV를 `1.3x`로 동기화한 `2026-08-29T06-18-51-883Z-public`(artifact hash `ee290c3864954447484aaf3003c0bb014ad50966e19571547306fe02e9ebe678)이며, 39.595초·1080x1920·30fps·H.264·AAC와 내부 표기 없는 대표 장면을 확인했다. 사용자의 전체 재생 검수와 승인, YouTube 수동 게시까지 완료했다.
- 실제 크롤링 검증은 YouTube, 네이버 DataLab, Gemini API quota를 소비한다.
- PWA 설치 메뉴와 홈 화면 아이콘 표현은 브라우저와 OS별로 달라 Android 실기기 동작은 아직 확인하지 못했다.
- 앱인토스 실제 트렌드 화면은 local mock BFF와 AIT Devtools, QR 실기기에서 검증했다. 2026-08-25 SDK Origin 전환 뒤 정식 서비스는 `apps.tossmini.com`, QR 테스트는 `private-apps.tossmini.com`을 사용하므로 Worker 허용 목록과 운영 CORS 검증도 두 Origin으로 유지한다. 재생 중 닫기에서는 iOS WebView iframe 합성 문제를 줄이기 위해 iframe 제거 뒤 두 frame을 기다린다. `20260905-5`에서 흰 화면은 개선됐고, 이후 복귀 위치 불안정은 플레이어 전환 때 피드가 unmount되어 로딩 화면으로 다시 시작하는 구조와 충돌할 가능성이 확인됐다. 콘텐츠를 overlay 아래에 유지하고, 실제 스크롤 루트를 저장하며 iOS의 지연 reset만 제한적으로 재보정한 `20260905-6`에서 흰 화면과 스크롤 복귀를 실기기로 확인했다.

## 로컬 실행

백엔드 의존 서비스를 시작한다.

```bash
docker compose up -d
```

백엔드를 실행한다.

```bash
cd backend
SPRING_PROFILES_ACTIVE=local ./gradlew bootRun
```

프론트엔드를 실행한다.

```bash
cd frontend
npm run dev
```

프로젝트에 복귀할 때는 저장소 루트에서 다음 명령을 먼저 실행한다.

```bash
./dev/context
```

작업 중 빠른 검사와 배포 전 전체 검사는 다음 명령을 사용한다.

```bash
./dev/verify
./dev/verify --full
```

비밀정보는 커밋 전 staged 변경과 전체 Git 이력을 검사한다.

```bash
./dev/check-secrets --staged
./dev/check-secrets --all
```

## 관련 문서

- [프로젝트 README](../README.md)
- [비즈니스 흐름](business-flow.md)
- [현재 작업과 다음 작업](work-items.md)
- [CI와 비밀정보 관리](ci-and-secret-management.md)
- [GA4·GTM 사용자 행동 분석](analytics.md)
- [키워드 기반 숏폼 기술 스파이크](media-shortform-spike.md)
- [숏폼 TTS 및 오디오 동기화 기술 스파이크](media-tts-spike.md)
- [숏폼 선정·편집·발행 정책](media-publishing-policy.md)
- [Vercel 프론트엔드 수동 배포](ops/frontend-deployment.md)
- [프로젝트 작업 규칙](../AGENTS.md)
