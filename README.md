# Trendzip

> 10대와 20대가 지금 무엇을 보고 검색하는지, 30~40대 사용자가 빠르게 이해할 수 있도록 정리하는 YouTube 트렌드 웹앱

[![CI](https://github.com/nadoran78/trendzip/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/nadoran78/trendzip/actions/workflows/ci.yml)
![Java](https://img.shields.io/badge/Java-17-007396)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.5.4-6DB33F)
![Next.js](https://img.shields.io/badge/Next.js-16.3.0-000000)

Trendzip의 서비스명은 **MZ 따라잡기**입니다. 한국 YouTube 인기 영상에서 키워드 후보를 찾고, 세대별 검색 관심도를 검증한 뒤 각 키워드가 왜 주목받는지 설명합니다. 사용자는 로그인 없이 10대 또는 20대 피드, 키워드 순위와 상세 분석을 탐색할 수 있습니다.

- Service: [https://trendzip.nadoran.com](https://trendzip.nadoran.com)

## Screens

<table>
  <tr>
    <th>세대 선택</th>
    <th>세대별 피드</th>
  </tr>
  <tr>
    <td><img src="docs/images/readme/landing-mobile.png" alt="Trendzip 세대 선택 화면" width="390"></td>
    <td><img src="docs/images/readme/feed-mobile.png" alt="Trendzip 10대 피드 화면" width="390"></td>
  </tr>
  <tr>
    <th>트렌드 랭킹</th>
    <th>키워드 상세</th>
  </tr>
  <tr>
    <td><img src="docs/images/readme/trend-mobile.png" alt="Trendzip 트렌드 랭킹 화면" width="390"></td>
    <td><img src="docs/images/readme/keyword-mobile.png" alt="Trendzip 키워드 상세 화면" width="390"></td>
  </tr>
</table>

## Key Features

- **세대별 트렌드 피드**: 10대와 20대 데이터를 분리해 오늘의 픽, 지금 뜨는 트렌드와 관련 영상을 제공합니다.
- **키워드 랭킹**: 최신 수집 결과를 기준으로 순위, 점수, 신규 진입과 순위 변동을 보여줍니다.
- **왜 뜨는지 설명**: 근거가 되는 YouTube 영상과 과거 순위를 바탕으로 Gemini가 생성한 설명을 제공합니다.
- **트렌드 그래프**: 날짜별 검색 관심도와 당시 순위를 데스크톱 호버, 모바일 탭과 키보드로 확인할 수 있습니다.
- **관련 콘텐츠 탐색**: 키워드와 연결된 영상 및 함께 살펴볼 키워드로 이동할 수 있습니다.
- **PWA 지원**: 모바일 홈 화면에 설치할 수 있으며 네트워크가 끊기면 전용 오프라인 상태를 제공합니다.
- **자동 수집**: 스케줄러가 외부 API 수집, 점수 산정, 설명 생성, 피드 교체와 캐시 무효화를 수행합니다.
- **앱인토스**: Toss WebView에서도 피드·랭킹·키워드 상세를 탐색하고 공식 YouTube iframe으로 영상을 재생합니다.
- **운영 숏폼 제작**: 최근 주제를 제외한 후보로 대본·음성·세로 영상을 만들고, 사람이 검수한 결과만 수동 게시합니다.

## Data Pipeline

```mermaid
flowchart LR
    YT[YouTube 인기 영상] --> Candidate[키워드 후보 추출]
    Gemini[Gemini] --> Candidate
    Candidate --> Filter[정규화·중복·플랫폼명 제거]
    Filter --> Naver[네이버 DataLab 세대별 검증]
    Naver --> Collect[키워드별 YouTube 영상 수집]
    Collect --> Curate[피드·관련 키워드 구성]
    Curate --> Explain[설명 생성·갱신]
    Explain --> DB[(PostgreSQL)]
    DB --> API[Spring Boot API]
    Cache[(Redis 조회 캐시)] <--> API
    API --> Web[Next.js Web]
```

TEEN과 TWENTY는 같은 후보 집합에서 시작하지만 검색 점수, 순위, 설명과 피드는 서로 독립적으로 저장합니다. 수집 실패나 빈 결과가 기존 정상 피드를 지우지 않도록 크롤링 실행 상태와 활성 피드를 별도로 관리합니다.

## Architecture

```mermaid
flowchart LR
    Browser[Browser] --> Next[Next.js]
    Toss[Apps in Toss WebView] --> Worker[Cloudflare Worker BFF]
    Next -->|REST · Service Token| Access[Cloudflare Access]
    Worker -->|REST · Service Token| Access
    Access --> Cloudflare[Cloudflare Tunnel]
    Cloudflare --> Caddy[Caddy]
    Caddy --> Spring[Spring Boot]

    Spring --> Postgres[(PostgreSQL)]
    Spring --> Redis[(Redis)]

    subgraph External APIs
        YouTube[YouTube Data API]
        DataLab[Naver DataLab]
        GeminiAPI[Gemini API]
    end

    Spring --> YouTube
    Spring --> DataLab
    Spring --> GeminiAPI
```

백엔드, PostgreSQL과 Redis는 Mac mini의 Docker Compose에서 프로젝트 단위로 실행됩니다. Cloudflare Tunnel과 Caddy가 공개 API 요청을 백엔드 컨테이너로 전달하며, 백엔드 Docker 이미지는 GHCR을 통해 배포합니다. Next.js 프론트엔드는 Vercel에 배포되어 `trendzip.nadoran.com`에서 서비스됩니다.

Next.js 서버와 앱인토스 전용 Worker는 각각 Cloudflare Access Service Token으로 원본 API에 접근합니다. 앱인토스 WebView는 `app-api-trendzip.nadoran.com`의 Worker BFF를 통해 허용된 읽기 API만 호출하며, 앱 번들에는 Service Token을 포함하지 않습니다. 로컬 실행과 운영 경계는 [앱인토스 README](apps-in-toss/README.md)와 [Worker README](workers/appintoss-bff/README.md)를 따릅니다.

## Tech Stack

| Area | Technologies |
|---|---|
| Frontend | Next.js 16.3, React 19.2, TypeScript 5.9, Tailwind CSS 4.3 |
| Apps in Toss | WebView SDK 3.1, React 19.2, Vite, TypeScript |
| Worker BFF | Cloudflare Workers, TypeScript, Wrangler |
| Media | Remotion, React, Gemini TTS, ffprobe |
| Backend | Kotlin 2.2, Spring Boot 3.5, Java 17 |
| Persistence | Spring Data JPA, jOOQ, Flyway |
| Data | PostgreSQL 16, Redis 7 |
| External API | YouTube Data API v3, Naver DataLab, Gemini 3.1 Flash-Lite |
| Infra | Vercel, Cloudflare Workers, Docker Compose, GHCR, Cloudflare Access·Tunnel, Caddy, Mac mini |
| Quality | Gradle Test, ktlint, ESLint, Oxlint, TypeScript, Node Test, Vitest, Gitleaks, GitHub Actions |

## Repository Structure

```text
trendzip/
├── .github/workflows/       # CI workflow
├── backend/                 # Kotlin + Spring Boot API and scheduler
├── frontend/                # Next.js App Router web application
├── apps-in-toss/            # Apps in Toss WebView application
├── workers/appintoss-bff/   # Read-only API gateway for Apps in Toss
├── media/                   # Remotion short-form draft, TTS, rendering and review tools
├── docker/                  # Local PostgreSQL initialization
├── infra/                   # Shared Mac mini reverse proxy configuration
├── design/                  # Confirmed screen designs
├── docs/                    # Business, status, convention and operations docs
├── dev/                     # Context, verification and secret scan commands
├── scripts/ops/             # Backend deployment and short-form generation/review
├── docker-compose.yml       # Local PostgreSQL and Redis
└── docker-compose.prod.yml  # Production backend stack
```

## Local Development

### Prerequisites

- JDK 17
- Node.js 24
- Docker with Compose v2

### 1. Start dependencies

```bash
docker compose up -d
```

PostgreSQL은 `localhost:5432`, Redis는 `localhost:6379`에서 실행됩니다. 루트 Compose의 기본 자격증명은 로컬 개발 전용입니다.

### 2. Run backend

```bash
cd backend
SPRING_PROFILES_ACTIVE=local ./gradlew bootRun
```

로컬 프로필은 기본적으로 크롤링 스케줄러와 실제 외부 API 호출을 비활성화합니다. `backend/.env.example`은 사용 가능한 변수의 참고 파일이며 Spring Boot가 자동으로 읽지 않습니다. 실제 수집을 테스트할 때만 필요한 API 키와 실행 옵션을 셸 또는 IDE 실행 환경에 명시적으로 설정합니다.

### 3. Run frontend

```bash
cd frontend
npm ci
cp .env.example .env.local
npm run dev
```

- Frontend: [http://localhost:3000](http://localhost:3000)
- Backend: [http://localhost:8080/api/health](http://localhost:8080/api/health)
- Swagger UI: [http://localhost:8080/swagger-ui/index.html](http://localhost:8080/swagger-ui/index.html)

## Short-form Operations

최초 실행 시 저장소 루트에서 미디어 의존성과 환경변수 파일을 준비합니다. 기존 `.env.local`은 유지합니다.

```bash
cd media
npm ci
cp -n .env.example .env.local
cd ..
```

`media/.env.local`의 `TRENDZIP_API_BASE_URL`, `MEDIA_OPERATIONS_API_KEY`, `GEMINI_API_KEY`를 설정합니다. Cloudflare Access로 보호된 API를 사용할 때는 `CLOUDFLARE_ACCESS_CLIENT_ID`와 `CLOUDFLARE_ACCESS_CLIENT_SECRET`도 함께 설정합니다.

저장소 루트에서 후보 조회 → 생성 → 전체 영상 확인 → 사람 검수 순서로 진행합니다.

```bash
# 후보와 최근 주제 제외 사유 조회: Gemini 호출·DRAFT 예약 없음
./scripts/ops/list-shortform-candidates.sh

# 적격 후보에서 자동 선정해 새 DRAFT·음성·영상 생성
./scripts/ops/generate-shortform.sh

# 또는 목록에서 eligible=true인 특정 ID를 지정해 생성
./scripts/ops/generate-shortform.sh --keyword-id 101

# 생성된 전체 영상을 확인한 뒤 등록·검수 결정 기록
./scripts/ops/review-shortform.sh
```

최근 30일 활성 주제는 선정 전에 제외하며 적격 후보가 없으면 생성하지 않고 보류합니다. 작품형 후보에는 출연진 보조 조사와 대본 반영이 적용됩니다. 생성은 Gemini 호출 비용과 운영 DRAFT 예약을 수반하며, 검수 스크립트는 확인한 영상의 등록·사람 결정을 기록합니다. 승인된 동일 MP4를 운영자가 YouTube에 수동 업로드·공개합니다.

ID 지정·dry-run·타임아웃 설정, 기존 manifest 재사용과 단계별 비용 경계는 [미디어 운영 안내](media/README.md)를 따릅니다.

## Environment Variables

실제 환경변수 파일은 Git에 커밋하지 않습니다. 전체 목록과 기본값은 다음 example 파일에서 확인할 수 있습니다.

- Backend local: [`backend/.env.example`](backend/.env.example)
- Backend production: [`backend/.env.prod.example`](backend/.env.prod.example)
- Frontend: [`frontend/.env.example`](frontend/.env.example)
- Media operations: [`media/.env.example`](media/.env.example)
- Apps in Toss: [`apps-in-toss/.env.example`](apps-in-toss/.env.example)
- Worker local: [`workers/appintoss-bff/.dev.vars.example`](workers/appintoss-bff/.dev.vars.example)

주요 외부 연동 값은 다음과 같습니다.

```env
YOUTUBE_API_KEY=
NAVER_CLIENT_ID=
NAVER_CLIENT_SECRET=
GEMINI_API_KEY=
POSTGRES_URL=
POSTGRES_USERNAME=
POSTGRES_PASSWORD=
REDIS_URL=
API_BASE_URL=
```

## API

모든 API는 `success`, `data`, `error` 필드를 가진 공통 응답 wrapper를 사용합니다.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | 서비스 상태 확인 |
| `GET` | `/api/feed?generation=TEEN` | 세대별 활성 피드 조회 |
| `GET` | `/api/keywords?generation=TEEN` | 세대별 키워드 순위 조회 |
| `GET` | `/api/keywords/{id}/explain` | 설명, 추이, 관련 영상과 키워드 조회 |

- Swagger UI: `/swagger-ui/index.html`
- OpenAPI JSON: `/v3/api-docs`

## Verification

먼저 `frontend/`, `media/`, `apps-in-toss/`, `workers/appintoss-bff/`에서 각각 `npm ci`로 의존성을 설치합니다. 기본 검증은 DB 없이 실행하는 quick 모드입니다.

```bash
./dev/verify
./dev/verify --quick
```

full 모드는 로컬 PostgreSQL을 시작하고 테스트 DB를 준비한 뒤 backend 전체 검증과 frontend production build, 앱인토스 `.ait` 번들 생성을 추가합니다. 검증 후에도 개발용 컨테이너는 종료하지 않습니다.

```bash
./dev/verify --full
```

| 대상 | quick | full |
|---|---|---|
| 공통 | 프로젝트 맥락·브랜치 연결, staged·unstaged diff 검사 | 동일 |
| Backend | ktlint | Flyway·jOOQ, 테스트·build |
| Frontend | ESLint·타입 검사 | 동일 + production build |
| Media | 타입 검사·테스트 | 동일 |
| Worker BFF | 타입 검사·테스트 | 동일 |
| Apps in Toss | Oxlint·타입 검사·테스트 | 동일 + `.ait` 번들 build |

위 검증 명령은 운영 숏폼 생성·예약·등록·검수를 실행하지 않습니다. 검사 구현은 [`dev/verify`](dev/verify), CI와 비밀정보 관리 기준은 [별도 운영 문서](docs/ci-and-secret-management.md)를 따릅니다.

비밀정보는 커밋 전 staged 변경과 전체 Git 이력을 각각 검사합니다.

```bash
./dev/check-secrets --staged
./dev/check-secrets --all
```

GitHub Actions는 pull request와 `develop` push에서 Gitleaks 검사를 먼저 실행하고, 성공한 경우에만 전체 통합 검증을 진행합니다.

## Project Status

랜딩, 세대별 피드, 트렌드 랭킹과 키워드 상세의 핵심 사용자 흐름이 공개되어 있습니다. 백엔드는 Mac mini 운영 환경에 수동 배포되어 있으며, 프론트엔드는 Vercel을 통해 [trendzip.nadoran.com](https://trendzip.nadoran.com)에서 제공됩니다. 앱인토스 WebView도 Worker BFF 기반 탐색·공식 YouTube iframe 재생과 피드 광고를 연결해 출시했습니다.

첫 숏폼은 운영 등록·사람 승인 후 YouTube에 수동 게시했습니다. 최근 주제 제외·ID 지정 생성·조회 타임아웃 보정과 작품형 출연진 조사·대본 개선도 반영되어 있습니다. 업로드·발행 자동화는 실제 게시 결과를 관찰한 뒤 별도 작업으로 검토합니다.

세부 구현 현황과 알려진 제약은 [프로젝트 현재 상태](docs/project-status.md), 활성 작업과 다음 우선순위는 [작업 목록](docs/work-items.md)에서 관리합니다.

## Documentation

- [비즈니스와 데이터 흐름](docs/business-flow.md)
- [프로젝트 현재 상태](docs/project-status.md)
- [현재 작업과 우선순위](docs/work-items.md)
- [앱인토스 실행·번들 안내](apps-in-toss/README.md)
- [앱인토스 Worker BFF 실행·운영 경계](workers/appintoss-bff/README.md)
- [백엔드 구현 컨벤션](docs/backend-convention.md)
- [CI와 비밀정보 관리](docs/ci-and-secret-management.md)
- [숏폼 생성·검수 운영 안내](media/README.md)
- [키워드 기반 숏폼 기술 스파이크](docs/media-shortform-spike.md)
- [숏폼 TTS 및 오디오 동기화 기술 스파이크](docs/media-tts-spike.md)
- [숏폼 선정·편집·발행 정책](docs/media-publishing-policy.md)
- [Mac mini 배포 절차](docs/ops/macmini-deployment.md)
- [CI/CD 확장 선택지](docs/ops/macmini-ci-cd-options.md)
