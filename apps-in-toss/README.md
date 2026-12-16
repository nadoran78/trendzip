# Trendzip 앱인토스 WebView

앱인토스 콘솔의 `appName=trendzip`에 연결하는 SDK 3.x WebView 프로젝트다. 공개 웹 `frontend/`와 별도로 번들하며, 세대별 피드·키워드 랭킹·키워드 상세의 읽기 요청은 Cloudflare Worker BFF만 통과한다.

```text
Apps in Toss WebView
  -> https://app-api-trendzip.nadoran.com
  -> Cloudflare Worker BFF
  -> Cloudflare Access Service Token
  -> protected Spring Boot API
```

- 앱 번들에는 원본 API URL, `CF-Access-*` 헤더, Service Token을 넣지 않는다.
- BFF URL은 공개값이며 production 번들은 `VITE_APPINTOSS_BFF_URL`로 `app-api-trendzip.nadoran.com`을 사용한다.
- 영상은 검증된 YouTube video ID로 만든 공식 iframe에서 재생한다. 앱 코드에서 새 탭, 외부 브라우저, YouTube 앱 이동 API를 호출하지 않는다.

## 로컬 실행

Node.js 24 환경에서 앱과 Worker의 의존성을 각각 설치하고 함께 실행해야 BFF CORS 경계까지 확인할 수 있다. 아래 두 터미널은 모두 저장소 루트에서 시작한다. 환경변수 파일이 이미 있으면 기존 값을 유지한다.

```bash
# terminal 1
cd workers/appintoss-bff
npm ci
cp -n .dev.vars.example .dev.vars
# .dev.vars에 Worker 전용 CF_ACCESS_CLIENT_ID/CF_ACCESS_CLIENT_SECRET 입력
npm run dev

# terminal 2
cd apps-in-toss
npm ci
cp -n .env.example .env.local
npm run dev
```

기본 조합은 Vite의 `http://localhost:5173`과 Wrangler의 `http://127.0.0.1:8787`이다. Worker `.dev.vars`의 `ALLOWED_ORIGINS`를 Vite Origin과 다르게 변경했다면 같은 값으로 맞춘다.

브라우저 AIT Devtools에서 다음을 확인한다.

1. 10대·20대 전환 시 피드와 랭킹이 BFF에서 다시 조회되는지
2. 랭킹 행·영상 카드·연관 키워드가 내부 화면 전환과 browser history로 이어지는지
3. 요청 실패 시 오류 문구와 `다시 시도`가 표시되는지
4. 영상이 미니앱 안의 공식 YouTube iframe에서 재생되는지

로컬 브라우저 결과만으로 토스 WebView 동작을 확정하지 않는다. 번들 업로드 후 QR 테스트와 실제 토스 앱에서 인라인 재생, 뒤로 가기, Safe Area를 다시 확인한다.

## 검사와 번들

의존성을 설치한 뒤 저장소 루트에서 다음 명령을 실행한다.

```bash
cd apps-in-toss
npm run lint
npm run typecheck
npm test
npm run build
```

`build`는 TypeScript 검사, Vite production build, `ait build`를 차례로 실행해 `trendzip.ait`를 생성한다. `.ait`, `dist/`, `.env.local`, Worker `.dev.vars`는 Git에 포함하지 않는다.

루트의 quick 모드는 앱인토스 lint·타입·테스트를 실행하고, full 모드는 여기에 `.ait` 번들 build를 추가한다. Worker BFF 타입 검사·테스트는 두 모드 모두 포함한다. 다음 명령은 저장소 루트에서 실행한다.

```bash
./dev/verify --quick
./dev/verify --full
```

## 운영 주소와 정책

운영 BFF, CORS, Cloudflare Access Service Token, QR Origin 검증은 [Worker BFF 문서](../workers/appintoss-bff/README.md)를 따른다. 앱인토스 콘솔·SDK 3.x·심사 준비 전체는 [앱인토스 배포 문서](../docs/ops/appintoss-deployment.md)를 참조한다.
