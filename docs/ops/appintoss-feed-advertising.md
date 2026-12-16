# 앱인토스 피드형 광고 운영

## 목적

Trendzip 앱인토스 WebView의 세대별 영상 피드에 이미지 강조형 배너 광고를 한 번만 노출한다. 광고 수익보다 정책 준수와 사용자 흐름 보존을 우선한다.

## 노출 정책

- 대상 화면: 10대·20대 영상 피드
- 위치: 네 번째 영상 카드 뒤
- 조건: 피드 영상이 다섯 개 이상이고, 광고 그룹 ID와 광고 SDK가 모두 준비된 경우
- 미노출 화면: 랭킹, 키워드 상세, YouTube 플레이어, 로딩·오류·빈 상태
- 제외 형식: 전면형 광고, 보상형 광고, 자동 새로고침, 클릭·노출 유도 UI

광고 SDK의 `ad` 표기와 클릭·노출 이벤트를 변경하지 않는다. 광고가 없거나 지원하지 않는 토스 앱·일반 브라우저에서는 슬롯을 렌더링하지 않는다.

광고 SDK는 앱 루트가 마운트될 때 한 번만 초기화한다. 피드 슬롯은 초기화 완료 뒤에만 배너를 부착하고, 초기화 실패·`No Fill`·렌더링 실패는 각각 내부 진단으로 구분하되 사용자 화면에는 빈 광고 영역을 남기지 않는다.

## 운영자 설정 순서

1. 앱인토스 콘솔에서 사업자 등록과 인앱 광고 이용 가능 상태를 확인한다.
2. `인앱 광고`에서 이미지 강조형 배너 광고 그룹을 생성한다.
   - 권장 이름: `trendzip_feed_image_v1`
   - 화면: 세대별 영상 피드
   - 위치: 리스트 중간
3. 콘솔에서 발급된 운영 `adGroupId`를 확인한다.
4. QR 실기기 테스트 전에는 공식 이미지형 테스트 ID `ait-ad-test-native-image-id`를 사용한다.
5. 테스트가 끝난 뒤 운영 `adGroupId`를 포함한 번들을 검토 요청하고, 승인 후 정식 출시한다.

## 디버그 번들

- `RELEASE_CHANNEL=dogfood`으로 빌드한 private candidate에서만 Eruda 디버그 콘솔을 포함한다.
- 이 번들은 공식 테스트 광고 ID로만 검증한다. 운영 `adGroupId`의 QR 테스트·반복 광고 요청은 하지 않는다.
- 콘솔에서 `[Trendzip ads]`로 시작하는 로그를 확인한다. 주요 상태는 `sdk_initializing`, `sdk_ready`, `attach_started`, `rendered`, `initialization_failed`, `no_fill`, `render_failed`다.
- 광고그룹 ID, 사용자 식별자, Access 자격증명은 진단 로그에 기록하지 않는다.
- 일반 출시 빌드에서는 디버그 콘솔 모듈을 build-time에 제거한다.

## 공개 빌드 설정

`apps-in-toss/.env.production`에 아래 값을 설정한다.

```env
VITE_AIT_FEED_AD_GROUP_ID=<콘솔에서 발급한 운영 adGroupId>
```

- 이 값은 광고 지면 식별자이므로 브라우저 번들에 포함되는 공개 값이다. API 키·Cloudflare Access 자격증명처럼 취급하지 않는다.
- 값이 비어 있으면 광고 코드는 실행되지 않는다.
- 테스트 ID는 QR 실기기 검증에만 사용하고 운영 번들에는 남기지 않는다. 운영 `adGroupId`로 QR 테스트나 광고 클릭을 반복하지 않는다.

## 배포·검증

1. QR 실기기 디버그 검증 번들은 `cd apps-in-toss && RELEASE_CHANNEL=dogfood VITE_AIT_FEED_AD_GROUP_ID=ait-ad-test-native-image-id npm run build`로 만든다.
2. 테스트 번들을 푸시한 뒤 iOS와 Android 토스 앱에서 피드를 연다.
3. 다섯 개 이상인 피드에서 네 번째 카드 뒤에 테스트 광고가 한 번만 보이는지 확인한다.
4. 스크롤, 세대 전환, 영상 재생·닫기, 뒤로 가기에서 카드·광고가 중복되거나 화면을 가리지 않는지 확인한다.
   - 광고 대상 요소의 너비가 화면 폭과 같은 `100%`인지 확인한다.
5. QR 검증을 마친 뒤에는 `.env.production`의 운영 `adGroupId`로 일반 `npm run build`를 실행해 검토 요청·정식 출시한다.
6. 운영 광고의 요청·수신·노출 성공은 출시 후 콘솔 광고 분석 탭에서 확인한다.

## 운영 관찰

- 첫 7일은 광고 요청 대비 수신·노출 성공률과 eCPM만 기록한다.
- 같은 기간 피드 진입 대비 키워드 상세·영상 재생 비율이 급격히 낮아지지 않는지 함께 확인한다.
- 이탈이 늘거나 렌더링 문제가 생기면 광고 그룹 ID를 비우고 새 번들을 배포해 우선 중단한다.
- 본인·지인에게 광고 클릭을 요청하거나 자동 새로고침을 구현하지 않는다.

## 관련 코드

- `apps-in-toss/src/lib/toss-ads.ts`
- `apps-in-toss/src/components/feed-ad-slot.tsx`
- `apps-in-toss/src/screens/feed-screen.tsx`
