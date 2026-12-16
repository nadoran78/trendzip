# Apps in Toss Worker BFF

Cloudflare Access로 보호된 Trendzip Spring Boot API를 앱인토스 WebView에 공개된 읽기 전용 경로로 제공한다. 앱 번들은 Access Service Token을 알지 못하고, Worker만 Cloudflare Secret으로 원본 API를 인증한다.

## 경계

```text
Apps in Toss WebView
  -> https://app-api-trendzip.nadoran.com
  -> Cloudflare Worker BFF
  -> Cloudflare Access Service Token
  -> https://api-trendzip.nadoran.com
```

- 허용 경로: `GET /api/feed?generation=TEEN|TWENTY`, `GET /api/keywords?generation=TEEN|TWENTY`, `GET /api/keywords/{id}/explain`
- 허용 Origin: 실제 서비스 `https://trendzip.apps.tossmini.com`, QR 테스트 `https://trendzip.private-apps.tossmini.com`
- Worker는 클라이언트의 `Cookie`, `Authorization`, `Host`, `CF-Access-*` 헤더를 원본으로 전달하지 않는다.
- Cache API에는 2xx 공개 응답만 30초 동안 저장한다. CORS 헤더는 캐시를 읽은 뒤에 붙인다.
- `workers.dev` 주소는 비활성화한다. 운영 공개 주소는 `app-api-trendzip.nadoran.com`뿐이다.

## 로컬 실행

Node.js 24 환경에서 저장소 루트부터 실행한다. 환경변수 파일이 이미 있으면 기존 값을 유지한다.

```bash
cd workers/appintoss-bff
npm ci
cp -n .dev.vars.example .dev.vars
# .dev.vars에 Worker 전용 Cloudflare Access Service Token 값을 입력
npm run dev
```

`API_BASE_URL`, 허용 Origin, timeout과 cache TTL은 `wrangler.jsonc`의 비밀이 아닌 구성값을 사용한다. `.dev.vars`는 로컬 전용이며 Git에 추가하지 않는다.

테스트와 타입 검사는 Secret 없이 실행된다.

```bash
npm run typecheck
npm test
```

## 운영 배포

Cloudflare Access에서 Worker 전용 Service Token과 해당 Token만 포함하는 `Service Auth` 정책을 먼저 만든다. Vercel용 Service Token을 재사용하지 않는다.

```bash
cd workers/appintoss-bff
npx wrangler login
npm run deploy
npx wrangler secret put CF_ACCESS_CLIENT_ID
npx wrangler secret put CF_ACCESS_CLIENT_SECRET
```

첫 `npm run deploy`는 Custom Domain과 Worker를 만들기 위한 bootstrap이다. 아직 Secret이 없으면 Worker는 원본을 호출하지 않고 `503 BFF_CONFIGURATION_ERROR`만 반환한다. 두 `wrangler secret put` 명령은 각각 새 Worker 버전을 즉시 배포하며, 두 번째 Secret 등록 뒤에만 원본 API를 호출할 수 있다.

`wrangler.jsonc`의 Custom Domain 최초 배포는 `app-api-trendzip.nadoran.com` DNS 레코드를 생성한다. 같은 이름의 기존 DNS 레코드가 있으면 배포 전에 제거하거나 Worker 도메인을 변경해야 한다. Secret 값과 `.dev.vars` 파일은 터미널 기록, Git, `.ait` 번들에 남기지 않는다.

## 배포 검증

배포 후 허용 Origin과 경로가 CORS 응답을 받고, 비허용 Origin은 CORS 헤더를 받지 않는지 확인한다.

```bash
curl -i \
  -H 'Origin: https://trendzip.apps.tossmini.com' \
  'https://app-api-trendzip.nadoran.com/api/feed?generation=TEEN'

curl -i \
  -H 'Origin: https://trendzip.private-apps.tossmini.com' \
  'https://app-api-trendzip.nadoran.com/api/feed?generation=TEEN'

curl -i \
  -H 'Origin: https://untrusted.example.com' \
  'https://app-api-trendzip.nadoran.com/api/feed?generation=TEEN'

curl -i -X POST \
  'https://app-api-trendzip.nadoran.com/api/feed?generation=TEEN'
```

Cloudflare Dashboard에서 Worker의 요청·오류·CPU와 Cache API hit을 확인한다. Worker는 공개 읽기 데이터만 제공하므로 CORS를 인증 수단으로 해석하지 않는다.

2026-08-25 앱인토스 공지 기준 SDK 3.x의 정식 서비스 Origin은 `apps.tossmini.com`, QR 테스트 Origin은 `private-apps.tossmini.com`이다. 운영 `ALLOWED_ORIGINS`에는 이 두 정확한 Origin만 유지하고, 새 SDK 또는 테스트 환경에서는 `wrangler tail --format json`의 `event.request.headers.origin`을 다시 확인한다.
