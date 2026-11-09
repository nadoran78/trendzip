# Trendzip Media Spike

Trendzip 키워드를 9:16 숏폼 MP4로 렌더링할 수 있는지 검증하는 독립 모듈이다. 첫 샘플은 운영 DB와 외부 미디어 자산을 사용하지 않는다.

## 실행

Node.js 24 환경에서 의존성을 설치한다.

```bash
npm ci
```

샘플 영상을 렌더링하고 출력 규격을 검사한다.

```bash
npm run render:sample
```

결과는 `out/made-in-korea.mp4`에 생성되며 Git에 포함되지 않는다. 렌더 명령은 `ffprobe-static`으로 다음 조건을 확인한다.

- 1080x1920
- 30fps
- 첫 템플릿의 고정 길이 36초
- H.264, yuv420p MP4
- 첫 스파이크에서 의도한 무음 출력

브라우저에서 장면을 조정할 때는 Studio를 사용한다.

```bash
npm run studio
```

사람 검수용 대표 장면 PNG 다섯 장을 생성한다.

```bash
npm run stills:sample
```

결과는 `out/stills/`에 생성되며 Git에 포함되지 않는다.

## TTS 스파이크

MEDIA-002는 기존 Gemini 결제 계정의 TTS Preview 모델을 사용한다. `media/.env.example`을 참고해 Git에 포함되지 않는 `media/.env.local`에 API 키를 설정한다.

```bash
cp .env.example .env.local
npm run tts:sample
```

기본 모델은 `gemini-3.1-flash-tts-preview`, 음성은 `Kore`다. 다음 환경변수로 로컬 실행 설정을 바꿀 수 있다.

```bash
GEMINI_TTS_MODEL=
GEMINI_TTS_VOICE=
GEMINI_TTS_STYLE=
GEMINI_TTS_REQUEST_INTERVAL_MS=3500
```

장면별 WAV와 `audio-manifest.json`은 `out/tts/`에 생성되며 Git에 포함되지 않는다. API 호출 없이 코드를 확인하려면 다음 명령을 사용한다.

```bash
npm test
npm run typecheck
```

manifest의 음성 길이, 장면 여백과 최소 길이로 계산한 timeline은 다음 명령으로 확인한다.

```bash
npm run timeline:sample
```

TTS 생성 후 narrated MP4와 장면별 대표 PNG를 렌더링한다.

```bash
npm run render:narrated
npm run stills:narrated
```

결과는 각각 `out/made-in-korea-narrated.mp4`, `out/narrated-stills/`에 생성된다. 렌더 전에 fixture 대본 hash, manifest와 WAV 파일 크기가 일치하는지 확인한다. 렌더 후에는 동적 영상 길이, H.264·yuv420p 영상과 단일 AAC 오디오 스트림을 `ffprobe-static`으로 검사한다.

기존 TTS를 재사용해 타입, 테스트, narrated 렌더와 대표 장면 생성을 한 번에 검증할 수 있다. 이 명령은 Gemini API를 호출하지 않는다.

```bash
npm run verify:narrated
```

최종 MP4는 기술 검증용이며 발음, 음량, 장면 전환과 자막 동기화를 사람이 확인하기 전에는 게시하지 않는다.

## 운영 초안 준비

MEDIA-004는 운영 API에서 10대·20대 키워드와 최근 30일 제작 이력을 읽고 하나의 편집 초안을 만든다. 후보는 설명과 근거 영상이 있고 최신 크롤링 스냅샷이 72시간 이내인 데이터만 사용한다. 보호된 키워드 상세 API는 영상의 `channelId`, 설명과 태그를 근거 선택용으로 제공한다. Gemini 1차 호출은 후보·편집 형식·사건 유형·관계 키워드와 영상 메타데이터의 원문 발췌만 선택한다. 기존 키워드 설명은 선정용 `contextSummary`일 뿐 사실 근거가 아니다.

애플리케이션은 1차 선택을 검증된 fact card와 Editorial Brief로 바꾸고, 선택 근거에서 직접 확인되지 않는 관련 키워드는 제거한다. 분류가 `작품`·`드라마`·`영화`·`시리즈`인 후보는 별도 Gemini Google Search grounding 호출로 출연진을 최대 3명까지 보조 조사한다. 응답의 배우 이름은 Brief에 넣고, 연결된 grounding 출처가 있으면 제목·URL을 `editorialBrief.castResearch`에 사람 검수용으로 보존한다. 출처 연결 없이 반환된 이름도 사용하되 `CAST_RESEARCH_UNGROUNDED` 경고와 함께 검수한다. 이 보조 정보는 영상 fact card를 대체하지 않으며 화면에는 출처를 노출하지 않는다.

2차 Gemini 작성기는 이 Brief만 입력받아 문안을 작성한다. 보조 조사가 성공하면 summary와 overview에 확인된 배우 한 명 이상을 포함하고, 실패·미확인·미적용이면 출연진 없이 기존 초안을 그대로 생성한다. 검색 장애·빈 결과·출처 없는 이름은 후보 제외나 예약 실패가 아니라 각각 `CAST_RESEARCH_UNAVAILABLE`, `CAST_RESEARCH_NO_RESULT`, `CAST_RESEARCH_UNGROUNDED` 검수 경고로 남긴다. 작성 결과의 이유는 2~3개이며 렌더 입력도 같은 범위를 허용한다. 작성 결과는 길이, 근거 ID, 내부 지표·세대 반응 주장, 근거 없는 수치와 긍정·부정 반응 단정을 검사한다. 계약 위반만 한 번 보정하며 HTTP 오류나 최종 검증 실패 시 기존 결정적 composer 결과를 fallback으로 사용하고 검토 경고를 남긴다.

현재 브랜치에는 MEDIA-008의 출연진 조사·대본 반영과 MEDIA-009의 최근 주제 사전 제외·ID 지정·타임아웃 보정이 함께 적용된다. 실행 순서는 후보 제한 병렬 조회 → 최근 주제 제외·ID 지정 → Gemini 선정 → 선택된 작품 출연진 조사 → Brief·대본 작성이다. 사전 검사에서 보류되면 출연진 조사도 호출하지 않는다. 새로 생성하는 초안부터 적용되며, 이미 예약된 manifest나 렌더 실행은 원래 문안을 유지한다.

`media/.env.local`에 다음 값을 설정한다. Cloudflare Access가 API를 보호하는 운영 환경에서는 service token 두 값도 함께 설정한다. 실제 키, 토큰과 운영 API 인증값은 Git에 커밋하지 않는다.

```bash
TRENDZIP_API_BASE_URL=https://api-trendzip.nadoran.com
MEDIA_OPERATIONS_API_KEY=
CLOUDFLARE_ACCESS_CLIENT_ID=
CLOUDFLARE_ACCESS_CLIENT_SECRET=
GEMINI_API_KEY=
MEDIA_GEMINI_REPAIR_DELAY_MS=3500
MEDIA_DRY_RUN_COUNT=1
MEDIA_DRY_RUN_INTERVAL_MS=3500
MEDIA_CANDIDATE_LIMIT_PER_GENERATION=10
MEDIA_CANDIDATE_DETAIL_CONCURRENCY=3
MEDIA_REQUEST_TIMEOUT_MS=15000
```

운영 API와 Gemini를 호출하지 않고 전체 코드 계약을 확인하려면 다음 명령을 사용한다.

```bash
npm test
npm run typecheck
```

중복 정책은 동일 콘텐츠 `BLOCK`, 활성 동일 사건 `BLOCK`, 최근 동일 주제 `HOLD`, 그 외 `ALLOW` 순서로 판정한다. `REJECTED`, `RETIRED` 이력은 동일 콘텐츠 hash가 아닌 사건·주제 판정에서는 제외한다.

MEDIA-009는 후보 선정 전에 최근 30일 조회 이력의 활성 콘텐츠와 canonical `topicKey`가 같은 후보를 제외한다. 활성 상태는 `DRAFT`, `RENDERED`, `REVIEW_REQUIRED`, `APPROVED`, `UPLOADED_PRIVATE`, `SCHEDULED`, `PUBLISHED`, `HOLD`, `NEEDS_REVISION`이다. 세대가 다르거나 키워드 공백·대소문자가 달라도 같은 topicKey면 제외한다. 새 크롤링·다른 편집 형식도 이 검사를 우회하지 않는다. 최종 초안의 hash·사건·주제 중복 검사도 유지한다.

Gemini 호출이나 DRAFT 예약 없이 현재 제작 후보와 제외 사유를 확인할 수 있다. 저장소 루트에서는 다음을 실행한다.

```bash
./scripts/ops/list-shortform-candidates.sh
# media/ 디렉터리에서는 npm run draft:candidates
```

JSON의 `candidates`에 키워드 ID·이름·세대·순위·topicKey·`eligible`·`reason`·`conflictingContentId`가 표시된다. 이 명령은 운영 API 읽기만 실행하며 Gemini 키가 필요 없다. 설명·근거 영상·72시간 현재성을 통과한 후보만 표시하고, 범위는 세대별 상위 10개다. `MEDIA_CANDIDATE_LIMIT_PER_GENERATION`으로 최대 20개까지 늘릴 수 있다. 목록 조회와 생성 사이에 후보·이력이 바뀔 수 있으므로 생성 시 다시 검증한다.

키워드 상세는 기본 3개씩 제한 병렬 조회하며 `MEDIA_CANDIDATE_DETAIL_CONCURRENCY`로 1~10개 사이에서 조정한다. 운영 API `GET`은 타임아웃·연결 실패와 HTTP `408`, `500`, `502`, `503`, `504`에 한해 1초 뒤 한 번 재시도한다. 각 시도의 제한 시간은 `MEDIA_REQUEST_TIMEOUT_MS`(기본 15초, 최대 120초)이며 응답 본문 읽기에도 적용된다. 마지막 실패에는 메서드·경로·키워드 ID·시도 횟수를 남긴다. 상세·목록·제작 이력 조회가 최종 실패하면 생성 전에 종료 코드 1로 멈추고, 실패한 조회를 후보 없음이나 빈 이력으로 취급하지 않는다. DRAFT 예약·등록·검수의 `POST`는 자동 재시도하지 않는다.

느린 운영 API에서 계속 타임아웃이 나면 먼저 생성 없는 조회 명령으로 확인하고, 필요하면 동시 요청을 줄이거나 제한 시간을 늘린다. 아래 설정은 해당 실행에만 적용된다.

```bash
MEDIA_CANDIDATE_DETAIL_CONCURRENCY=1 MEDIA_REQUEST_TIMEOUT_MS=60000 \
  ./scripts/ops/list-shortform-candidates.sh
```

루트 생성 명령에도 같은 환경변수를 사용할 수 있다. `MEDIA_REQUEST_TIMEOUT_MS`는 기존처럼 Gemini 선정·작성 요청 제한 시간에도 적용된다.

DB 예약 없이 현재 후보, Gemini 선택 결과와 시스템 조립 문안을 확인하려면 dry-run을 사용한다.

```bash
npm run draft:dry-run

# 목록에 나온 특정 후보만 평가 (DRAFT 예약 없음)
npm run draft:dry-run -- --keyword-id 101
```

결과는 `out/operational-dry-runs/`에 JSON으로 저장된다. 동일 입력에 대한 후보·`topicKey` 일관성과 시스템 생성 `eventKey`를 비교할 때는 Gemini 선택·작성 호출을 세 번 순차 실행하고, 작품 후보에는 각 반복마다 출연진 보조 조사도 실행한다.

```bash
MEDIA_DRY_RUN_COUNT=3 npm run draft:dry-run
```

반복 실행 사이에는 기본 3.5초 간격을 두며 `MEDIA_DRY_RUN_INTERVAL_MS`로 조정할 수 있다. 후보와 최근 이력은 한 번만 조회하고 모든 반복에서 동일한 입력을 사용한다. dry-run은 `reserveDraft()`를 호출하지 않는다. 보고서 v5는 반복별 최종 selection·근거·`finalDraft`, 작성 진단, 중복 판정과 콘텐츠 hash만 기록한다. 선택 보정과 작성 fallback·실패 상세는 실제 발생한 반복에만 추가하며 중간 `factCards`, `editorialBrief`, `writerDraft`와 전체 `manifestPreview`는 중복 저장하지 않는다. 출연진 보조 조사의 출처는 실제 예약 manifest의 `editorialBrief`에만 보존한다. `topicKey`는 정규화한 키워드 hash로, `eventKey`는 `topicKey`, 최종 편집 형식과 크롤링 실행 ID로 생성하므로 문구 변화에 영향을 받지 않는다. 선택기의 후보 밖 ID·원문 불일치와 작성기의 복구 가능한 계약 위반은 각각 `MEDIA_GEMINI_REPAIR_DELAY_MS` 뒤 한 번만 보정한다. 작성 단계가 실패해도 검증 입력 기반 fallback으로 초안을 계속 만들며 `EDITORIAL_WRITER_FALLBACK` 경고와 실패 진단을 남긴다. 단계 진단은 `SELECTION`, `FACT_ASSEMBLY`, `BRIEF_ASSEMBLY`, `WRITING`, `WRITER_VALIDATION`, `COMPOSITION`, `DUPLICATE_POLICY`를 사용한다. 출처·관련 키워드 제거·형식 fallback·작성 fallback·출연진 조사 경고는 사람 검수용이며 예약을 자동 차단하지 않는다.

`npm run draft:prepare`는 중복 정책이 `ALLOW`인 경우에만 운영 API에 `DRAFT`를 예약한다. 생성된 검토 manifest는 `out/operational-drafts/{contentHash}.json`에 저장된다. `HOLD` 또는 `BLOCK`이면 예약과 파일 생성을 하지 않고 종료 코드 `2`를 반환한다. 이 단계에서는 TTS, 영상 렌더링과 게시를 실행하지 않는다.

자동 선정은 사전 검사를 통과한 후보만 Gemini에 전달한다. 후보가 전부 제외되거나 현재성·근거 조건을 통과한 후보가 없으면 `NO_ELIGIBLE_CANDIDATE`로 보류한다. `--keyword-id`는 같은 후보 범위 안에서만 선택하며, 범위 밖 ID는 `KEYWORD_NOT_AVAILABLE`, 최근 주제 ID는 `RECENT_TOPIC`으로 종료한다. 다른 후보로 임의 대체하거나 중복 정책을 우회하지 않는다. 이 경우 Gemini·TTS·렌더·예약 호출은 0회이고 종료 코드는 `2`다. dry-run도 같은 검사를 적용하고 반복 실행 없이 `iterations: []`·시도 횟수 0인 진단 보고서를 저장한다. 인자 형식 오류는 종료 코드 `1`이다.

개별 준비 명령도 `npm run draft:prepare -- --keyword-id 101`로 지정할 수 있으며, 기존 출력 디렉터리 인자와 함께 쓸 수 있다. `draft:dry-run`에도 동일하게 적용된다. 생성 대상이 없으면 새 후보가 수집되거나 이력이 정책상 제외 대상에서 벗어날 때까지 보류한다. 재실행마다 실패 후보를 별도로 누적하지 않고 현재 이력으로 제외 대상을 계산한다.

## 운영 TTS·렌더·사람 검수

MEDIA-005는 예약된 manifest v4 하나를 불변 입력으로 사용한다. TTS는 Gemini 비용이 발생하므로 명시적으로 실행하고, 기본 출력 디렉터리는 콘텐츠 ID와 실행 시각으로 격리한다. 운영 렌더는 처음부터 워터마크 없는 `PUBLIC_CANDIDATE` 공개 후보 영상 하나를 만든다. 공개 후보는 음성·자막·장면 전환을 함께 `1.3x`로 렌더하고, 샘플과 일반 narrated 렌더는 `1.0x`를 유지한다. 사람 검수 상태는 MP4 화면이 아니라 render manifest와 운영 API의 등록·결정 이력으로만 관리한다.

저장소 루트에서는 아래 운영 스크립트로 초안 준비부터 렌더링까지 한 번에 실행할 수 있다.

```bash
# 새 후보를 선정해 DRAFT 예약부터 시작
./scripts/ops/generate-shortform.sh

# 후보 목록에서 eligible=true인 ID를 선택
./scripts/ops/generate-shortform.sh --keyword-id 101

# 이미 예약된 DRAFT manifest를 사용
./scripts/ops/generate-shortform.sh media/out/operational-drafts/<content-hash>.json
```

생성 스크립트는 `draft:prepare -> tts:operational -> render:operational`만 실행한다. 운영 API 등록과 사람 승인은 실행하지 않으며, 성공한 마지막 실행 경로를 Git에서 제외된 `media/out/operational-renders/.latest-run`에 기록한다. `draft:prepare`가 `HOLD` 또는 `BLOCK`이면 비용이 발생하는 TTS 전에 종료한다.

`--keyword-id=101` 문법도 지원한다. manifest 경로와 `--keyword-id`는 함께 사용할 수 없다. 이미 예약된 manifest 경로는 기존 콘텐츠를 이어서 렌더링하는 경로이며 새 주제 선정·제외 검사를 다시 실행하지 않는다.

출력된 `video.mp4` 전체와 대표 장면을 확인한 뒤 아래 명령으로 등록과 검수 결정을 연속해서 기록한다. 실행 경로를 생략하면 `.latest-run`의 최근 공개 후보 실행을 사용한다.

```bash
./scripts/ops/review-shortform.sh

# 또는 특정 실행 결과 지정
./scripts/ops/review-shortform.sh media/out/operational-renders/<content-id>/<run-directory>
```

검수 스크립트는 결정, 검수자와 사유를 입력받고 선택한 결정 문자열을 다시 입력해야만 등록을 시작한다. 등록 성공 후 검수 API가 실패한 경우 같은 명령을 다시 실행하면 이미 완료된 등록을 건너뛰고 검수부터 재개한다. 이미 결정된 아티팩트는 중복 등록하거나 다시 검수하지 않는다. `APPROVED` 결과는 검수한 동일 MP4를 운영자가 YouTube Studio에서 비공개 업로드한 뒤 수동 공개한다. 이 모듈에는 업로드 명령이 없으므로, 업로드 자동화는 실제 운영 검증 뒤 후속 작업으로 진행한다.

아래 개별 명령은 장애 확인이나 특정 단계 재실행에 사용한다.

```bash
npm run tts:operational -- out/operational-drafts/<content-hash>.json
```

명령이 출력한 실행 디렉터리에는 원본 `source-manifest.json`, 장면별 WAV와 `tts/audio-manifest.json`이 생성된다. 일부 장면 생성이 실패하면 임시 디렉터리를 제거하고 완성 실행으로 노출하지 않는다. 같은 경로를 덮어쓰지 않으므로 실패한 실행 뒤에는 새 명령을 실행한다.

기존 음성을 사용해 MP4, 대표 장면과 render manifest를 만든다. 이 단계는 Gemini API를 호출하지 않는다.

```bash
npm run render:operational -- out/operational-renders/<content-id>/<run-directory>
```

렌더가 성공하면 다음 결과가 같은 실행 디렉터리에 남는다.

- `video.mp4`: 1080x1920, 30fps, H.264·AAC 공개 후보 영상
- `stills/*.png`: 장면별 대표 프레임 다섯 개
- `render-props.json`: 실제 음성 길이와 `1.3x` 재생 속도로 계산한 Remotion 입력
- `render-manifest.json`: `PUBLIC_CANDIDATE` 프로필, 재생 속도, 원본, 음성, props, MP4, 대표 장면 hash와 TTS·영상 규격

렌더 중 실패하면 임시 MP4, 대표 장면과 props를 제거한다. 완성된 `render-manifest.json`이 있는 실행은 덮어쓰지 않는다. 일반적으로 파일을 바꿔 재렌더하려면 새 실행 디렉터리를 만들고 TTS부터 다시 생성한다.

이전 버전에서 내부 검수 문구가 포함되었거나 `1.3x` 이전 속도로 생성된 **미등록·미검수** 실행은, Gemini를 다시 호출하지 않고 기존 WAV와 원본 manifest만 복제해 새 공개 후보로 렌더링할 수 있다. 원본 실행은 보존하고 새 실행 디렉터리에만 `PUBLIC_CANDIDATE` 결과를 만든다.

```bash
npm run render:public-candidate -- \
  out/operational-renders/<content-id>/<legacy-run-directory>
```

성공하면 새 실행 경로를 `.latest-run`에도 기록하므로, 이후 `./scripts/ops/review-shortform.sh`는 이 `1.3x` 공개 후보를 기본 대상으로 사용한다. 등록 또는 검수 결정이 이미 기록된 실행은 이 명령으로 복제할 수 없다. 해당 결과는 불변 이력으로 보존하고, 수정이 필요하면 새 `DRAFT`에서 다시 시작한다.

운영 백엔드에 V8 migration이 배포된 뒤 공개 후보를 등록할 수 있다. 등록 명령은 `PUBLIC_CANDIDATE` 프로필, 모든 파일 hash와 ffprobe 메타데이터를 다시 확인한 후 API를 호출하며 콘텐츠를 `REVIEW_REQUIRED`로 전환한다. 이전 `운영 검수본` 오버레이가 포함된 render manifest는 등록 대상이 아니다.

```bash
npm run draft:register -- out/operational-renders/<content-id>/<run-directory>
```

개별 CLI를 직접 사용할 때도 `video.mp4` 전체와 대표 장면을 먼저 확인한다. `1.3x` 음성의 발음·속도·음량, 장면 전환·자막 싱크·겹침, 두 이유와 근거, CTA와 AI 제작 보조 공개를 모두 확인하기 전에는 등록과 결정을 기록하지 않는다.

```bash
npm run draft:review -- out/operational-renders/<content-id>/<run-directory> \
  --decision=APPROVED \
  --reviewer=operator \
  --reason="전체 영상과 근거를 확인했습니다."
```

`--decision`은 `APPROVED`, `NEEDS_REVISION`, `REJECTED` 중 하나다. 검수자와 사유는 필수이며 등록된 최신 아티팩트 hash가 아니면 결정할 수 없다. `NEEDS_REVISION`은 같은 대본으로 음성·렌더를 다시 만들 때 사용한다. 대본이나 근거를 고쳐야 하면 기존 hash를 수정하지 말고 MEDIA-004에서 새 `DRAFT`를 생성한다. 이전 렌더와 검수 결정은 DB에 보존한다.

테스트와 CI는 가짜 TTS client와 임시 파일을 사용하며 Gemini API나 운영 등록·검수 API를 호출하지 않는다. `GEMINI_API_KEY`, `MEDIA_OPERATIONS_API_KEY`와 Cloudflare service token은 `.env.local`에만 두고 manifest나 로그에 기록하지 않는다. 승인 명령은 자동 파이프라인에 포함하지 않는다.

정책, 라이선스와 후속 판단은 [`docs/media-shortform-spike.md`](../docs/media-shortform-spike.md)를 따른다.
TTS 선택과 비용 경계는 [`docs/media-tts-spike.md`](../docs/media-tts-spike.md)를 따른다.
운영 후보와 중복 판정 기준은 [`docs/media-publishing-policy.md`](../docs/media-publishing-policy.md)를 따른다.
