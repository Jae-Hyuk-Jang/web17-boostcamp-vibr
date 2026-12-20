# CLAUDE.md

이 파일은 Claude Code(claude.ai/code)가 이 저장소에서 작업할 때 참고하는 가이드입니다.

## 프로젝트 개요

VIBR — 소셜 뮤직 큐레이션 플랫폼 (Next.js 웹 클라이언트 + NestJS API), 부스트캠프 4인 팀 프로젝트. "링크 공유"로 끝나던 음악 추천을 [추천 → 재생 → 반응]이 이어지는 흐름으로 바꾸고, 장르 유사도 기반 알고리즘이 아니라 팔로우/좋아요 같은 사람 사이의 관계를 통해 음악을 추천하는 것이 핵심 컨셉입니다.

## 모노레포 구조

pnpm workspaces + Turborepo. `apps/*`는 배포 대상, `packages/*`는 `workspace:*`로 소비되는 공유 라이브러리입니다.

- `apps/web` — Next.js 16 (App Router) 프론트엔드, 3000번 포트
- `apps/api` — NestJS 백엔드, 3002번 포트, prefix `/api`
- `packages/dto` — **API 계약의 단일 진실 공급원(source of truth).** class-validator/class-transformer 기반 DTO, 공유 enum, 도메인별 요청/응답 타입을 담고 있음(`src/<domain>.dto.ts` 한 파일에 그 도메인의 요청·응답, enum과 상수는 `src/<domain>.values.ts`). `apps/api`, `apps/web`이 `@repo/dto`를 resolve하려면 먼저 빌드(`pnpm dto`)돼야 하므로, DTO를 수정하면 반드시 다시 빌드할 것.
- `packages/eslint-config`, `packages/typescript-config` — lint/tsconfig 베이스. UI 부품은 웹만 쓰므로 공유 패키지가 아니라 `apps/web/src/ui`에 둔다

## 디렉터리 구조

### `apps/api/src`

```
src
├── app.module.ts / app.controller.ts / app.service.ts / main.ts
├── common
│   ├── cursor-page.ts                        # 목록 응답의 한 페이지와 다음 커서를 자르는 toCursorPage
│   ├── decorators/userId.decorator.ts        # 요청에서 인증된 userId 추출
│   ├── filter/all-exception.filter.ts        # 전역 예외 응답 포맷
│   ├── guards/auth.guard.ts                  # 필수 인증 가드
│   ├── guards/auth.optional-guard.ts         # 선택적 인증 가드
│   └── interceptors/                         # comment/follow/like 스트림 로깅 인터셉터
├── infra
│   └── redis/                                # redis-keys, redis-stream 유틸/타입 (Streams 이벤트 버스)
└── modules
    ├── auth/           # Google OAuth, JWT 발급 (dto/, types.ts)
    ├── comment/        # controller/service/repository + entities/
    ├── feed/           # 홈 피드 선반 (sources/, spec/)
    ├── follow/
    ├── like/
    ├── log/            # 클라이언트 로그 수집
    ├── music/
    ├── noti/           # 알림
    ├── now-playlist/   # 현재 재생 큐
    ├── playlist/
    ├── post/           # 반응 기록: 공개 플레이리스트와 1:1, 좋아요·댓글·알림이 가리키는 키
    ├── privacy/        # 약관 동의
    ├── seed/           # 개발용 시드 데이터
    ├── trending/       # internal/, jobs/, rank/, stream/ (Redis 기반 랭킹)
    ├── upload/         # NCP object storage 업로드
    └── user/
```

각 도메인 모듈은 대체로 `*.controller.ts → *.service.ts → *.repository.ts → entities/*.entity.ts` 구성이며, 테스트는 `*.spec.ts`로 같은 폴더 또는 `spec/`에 위치합니다.

### `apps/web` (`app/` = 라우트, `src/` = 나머지)

```
app
├── (home)/                    # 홈 피드
├── archive/                   # 보관함
├── auth/google/               # Google 로그인 시작·콜백 route handler와 둘만 쓰는 서버 코드(google-oauth.ts)
├── post/[id]/
├── profile/[id]/posts/, profile/
├── setting/terms/, setting/
├── offline/                   # PWA 오프라인 페이지
├── youtube/search/            # 유튜브 검색 프록시 route handler(API 키를 서버에만 둔다)
├── layout.tsx / error.tsx / not-found.tsx / manifest.ts / globals.css
├── Providers.tsx              # 레이아웃이 쓰는 클라이언트 Provider(QueryClientProvider)

src
├── components
│   ├── archive/ feed/ layout/ noti/ player/ playlist/
│   ├── post-card/ post-detail/ privacy-consent/ profile/ profile-posts-feed/ search/ sidebar/
├── constants          # auth, player, playlist, search, sidebar, terms
├── hooks              # 화면 상태를 다루는 훅(훅과 그 타입 파일만 둔다). 묶음(index.ts) 없이 파일에서 가져온다
│   ├── player/ post-card/ post-detail/ search/   # 한 도메인만 쓰는 훅(폴더 이름은 components의 도메인 폴더와 같다)
│   ├── useAuthMe.ts   # 로그인 여부(useAuthMe)와 로그인해야 하는 동작 앞의 확인(useRequireLogin)
│   ├── use*.ts        # 그 밖에 도메인을 모르거나 여러 도메인이 쓰는 훅(useIsMobile, useMusicActions 등)
├── mappers            # itunes/youtube 트랙 → 내부 Music 타입 정규화, 서버에 보낼 곡(musicToRequestDto)
├── modals             # 모달 하나 = 파일 하나(ContentWriteModal, LoginModal, PostCardDetailModal 등)와 이들을 여는 ModalContainer
├── services           # 서버 데이터. 요청(api)과 그 결과를 담는 TanStack Query 캐시(cache)
│   ├── api/
│   │   ├── internal/     # apps/api 호출 래퍼 (client.ts + 도메인별 파일, 사용 기록을 모아 보내는 log.ts)
│   │   ├── itunes/ youtube/   # 서드파티 음악 검색 직접 호출
│   ├── cache/            # 서버 데이터를 읽고 바꾸는 훅, 엔터티별 한 파일(playlist, post, follow, profile, user, feed, noti, nowPlaylist, privacy, music, auth)
│   │   ├── queryClient.ts    # TanStack Query 클라이언트 생성과 공용 정책(쿼리 기본값, mutation 실패 알림, 세션 만료)
│   │   ├── queryKeys.ts      # 쿼리 키(엔터티별 키 객체)와 변경 뒤 갱신할 캐시 목록(invalidationTargets)
│   │   ├── invalidateTargets.ts   # 그 목록대로 캐시를 무효화하는 함수
├── stores             # Zustand: player, modal, notiOverlay
├── ui                 # 앱 데이터를 모르는 부품. 부품 하나 = 파일 하나(Button, ModalShell, SearchField, ListRow, Menu 등)
├── utils              # 화면과 서버를 모르는 함수(브라우저 저장소, 링크 복사, 커서 페이지, clamp 등). components·modals·ui·stores·services·hooks를 가져오면 lint가 막는다
```

### `packages`

```
packages
├── dto/src
│   ├── {comment,feed,follow,like,log,music,noti,now-playlist,
│   │    playlist,post,privacy,user}.dto.ts    # 도메인마다 한 파일: 그 도메인의 요청·응답 DTO
│   ├── cursor-page.dto.ts   # 커서로 이어 받는 목록 응답의 한 페이지(CursorPageDto: items, nextCursor). 목록 응답은 모두 이 모양
│   ├── {comment,feed,music,noti,playlist,privacy,user}.values.ts   # enum과 상수(데코레이터 클래스와 분리)
│   ├── index.ts      # @repo/dto: 전부 내보냄
│   └── values.ts     # @repo/dto/values: 값만 내보냄(웹이 값을 가져올 때 데코레이터 클래스가 딸려 오지 않게)
├── eslint-config      # base.mjs, next.js
└── typescript-config   # base.json, nextjs.json
```

## 명령어

특별한 언급이 없으면 저장소 루트에서 실행합니다.

```bash
corepack enable && pnpm install   # 초기 설정
docker compose up -d              # mysql, redis (로컬 인프라)
pnpm dto                          # packages/dto 빌드 — DTO 변경 후 dev/build 전에 필수
pnpm dev                          # apps/web + apps/api 동시 실행 (turbo --filter=api --filter=web)
pnpm lint                         # 전체 패키지 대상 turbo run lint
pnpm check-types                  # turbo run check-types
pnpm build                        # turbo run build
pnpm format                       # prettier --write
```

앱별 명령어 (`apps/api` 또는 `apps/web` 디렉터리에서):

```bash
pnpm dev                          # 개별 앱 dev 서버
pnpm lint                         # eslint --fix (api) / eslint --max-warnings 0 (web)
pnpm check-types                  # web: next typegen && tsc --noEmit

# apps/api 전용
pnpm test                         # jest, 유닛 스펙 (소스와 같은 위치의 *.spec.ts)
pnpm test -- <path or -t name>    # 단일 테스트 파일 / 이름 패턴 실행
pnpm test:watch
pnpm test:cov
pnpm test:e2e                     # jest --config ./test/jest-e2e.json
```

커밋 시 Husky + lint-staged가 staged 파일에 prettier/eslint를 실행하고, commitlint(`commitlint.config.js`)가 커밋 메시지에 Conventional Commits 규칙을 강제합니다. `type`은 `feat|fix|docs|style|refactor|test|chore|revert|perf|ci|design` 중 하나여야 하고(표준 세트에 UI/디자인 전용 `design` 추가), `scope`를 쓸 경우 소문자여야 합니다(`scope-case: lower-case`). 커밋 메시지는 제목과 본문 모두 영어로 씁니다(이슈·PR은 템플릿대로 한국어). 예: `feat(post): add optimistic update for likes`.

AI 도구가 도운 커밋에는 `Co-Authored-By` 대신 `Assisted-by: 도구:모델` 트레일러를 붙입니다(예: `Assisted-by: Claude Code:claude-opus-5-5`). `Co-Authored-By`는 사람 공동 저자용입니다. PR을 만들 때는 본문의 "AI 사용" 섹션에 도구와 사용 범위를 적습니다.

`gh issue create`/`gh pr create`를 실행하기 전에는 반드시 해당 템플릿(`.github/ISSUE_TEMPLATE/bug.md` 또는 `task.md`, `.github/pull_request_template.md`)을 실제로 열어서 그 포맷을 따르세요 — 이 요약 문장만 보고 자체 포맷으로 대체하지 않습니다. 이슈·PR 본문은 결과 요약이 아니라 배경과 이유부터 씁니다. 상세 규칙은 `docs/conventions.md` §6(커밋·PR)을 참고하세요.

## 백엔드 아키텍처 (`apps/api`)

NestJS, `src/modules/*` 아래 도메인별 모듈 구조 (auth, user, post, comment, follow, like, music, playlist, now-playlist, noti, upload, privacy, log, seed, feed, trending). 각 도메인 모듈은 대체로 `*.controller.ts` → `*.service.ts` → `*.repository.ts` (TypeORM `Repository<Entity>` 래퍼) → `entities/*.entity.ts` 순서를 따릅니다.

역할이 뚜렷이 구분되는 두 가지 데이터스토어를 사용합니다:

- **MySQL (TypeORM)** — 사용자, 게시글, 플레이리스트 등 핵심 관계형 데이터. 엔티티는 `app.module.ts`의 glob으로 자동 탐색되며, `synchronize`는 production 외 환경에서 켜져 있습니다.
- **Redis (`ioredis` / `@nestjs-modules/ioredis`)** — 캐시이자 **Redis Streams 이벤트 버스**로 사용됩니다. 도메인 이벤트를 `infra/redis/redis-stream.util.ts` / `redis-keys.ts`를 통해 push하면, 스트림 컨슈머(`modules/trending/stream/trending-steam.consumer.ts`)가 이를 소비해 트렌딩 점수를 요청 경로와 분리된 비동기 흐름으로 갱신합니다.

주목할 만한 모듈:

- `modules/feed` — 홈 피드를 출처별 선반(팔로우한 사람, 지금 인기, 새로 올라온)으로 구성합니다. 선반마다 `sources/{following,trending,recent}.source.ts`(모두 `feed-source.interface.ts`의 `FeedSource` 구현)가 대상·순서·커서를 정하고, `FeedService`가 선반 순서(`SHELF_ORDER`)대로 모읍니다. 새 선반을 추가할 때는 서비스에 분기를 넣지 말고 `FeedSource`를 구현해 선반 목록에 등록하세요. 피드에는 공개 플레이리스트만 나오며, 그 조건은 `sources/public-playlist.query.ts` 한 곳에 있습니다.
- 응답은 웹이 받은 그대로 그릴 수 있게 정합니다. 목록은 화면에 그릴 순서로 주고(알림은 최신순, 댓글은 쓴 순서), 쓰기는 웹이 화면을 맞추는 데 필요한 값을 돌려줍니다(만든 댓글, 반영 직후의 좋아요·팔로우 상태). 여러 개를 다루는 요청은 한 번에 받습니다(곡 등록 `POST /music`은 곡 배열을 받아 받은 순서대로 돌려준다). 누르면 그 상태가 되는 요청(좋아요, 팔로우)은 이미 그 상태여도 거절하지 않고 지금 상태를 돌려줍니다. 같은 요청이 겹치거나 다른 탭에서 먼저 바꿔도 웹이 따로 처리할 것이 없게 하려는 것입니다. 이때 아무것도 바꾸지 않은 요청은 트렌딩 스트림에 남기지 않습니다(`common/interceptors/logging.utils.ts`의 `respondWithChange`). 웹이 받은 값을 다시 정렬하거나, 항목마다 요청하거나, 쓴 뒤에 다시 받아야 한다면 API를 고칩니다. 화면이 필요한 것만 고르는 일(`select`, 문구, 날짜 표시)은 웹에 둡니다.
- 목록 응답(피드 선반, 팔로우 목록, 사용자 검색, 사용자의 게시글)은 모두 `@repo/dto`의 `CursorPageDto`입니다. limit + 1개를 조회한 뒤 `common/cursor-page.ts`의 `toCursorPage`로 한 페이지와 다음 커서를 나눕니다. 사용자의 게시글 목록은 게시글 상세와 같은 모양으로 주어, 프로필의 격자와 세로 피드가 한 요청으로 그립니다(게시글마다 상세를 다시 받지 않는다).
- `modules/trending` — Redis 스트림 기반 랭킹(`stream/`, `rank/trending-rank.store.ts`)과 `@nestjs/schedule`을 이용한 스케줄 감쇠(`jobs/trending-decay.job.ts`)로 구성됩니다.

인증: 커스텀 JWT(`@nestjs/jwt`, 30분 만료)를 `AuthGuard`(`common/guards/auth.guard.ts`, `Authorization: Bearer <token>` 헤더 필요)로 검증하며, 인증이 선택적인 엔드포인트는 `auth.optional-guard.ts`를 사용합니다(헤더가 없거나 토큰이 만료·위조돼 검증에 실패하면 401 대신 비로그인 요청으로 통과하고, `Bearer` 형식이 아닌 헤더만 401로 거부). 유저 id는 `common/decorators/userId.decorator.ts`로 추출합니다. OAuth는 Google(`modules/auth`)이며 토큰 교환은 서버 사이드에서 이뤄집니다. 업로드는 `modules/upload`를 거쳐 NCP(네이버 클라우드) 오브젝트 스토리지로 전송됩니다(`@aws-sdk/client-s3`, S3 호환 엔드포인트). 전역 예외 응답 형식은 `common/filter/all-exception.filter.ts`에서 정의합니다.

## 프론트엔드 아키텍처 (`apps/web`)

Next.js App Router 구조로, `app/`에는 라우트/레이아웃과 그것만 쓰는 파일(레이아웃의 클라이언트 Provider `app/Providers.tsx`, Google 로그인 route handler의 서버 코드 `app/auth/google/google-oauth.ts`)만 두고 나머지(`components`, `modals`, `ui`, `hooks`, `services`, `stores`, `mappers`, `constants`, `utils`)는 모두 `src/`에 둡니다. import alias `@/*` → `src/*`.

- **상태 관리**: 전역 UI 상태(재생/모달/알림 오버레이)는 `src/stores`의 Zustand 스토어(player, modal, notiOverlay)에 두고, 서버 상태는 TanStack Query(쿼리 키는 `src/services/cache/queryKeys.ts` 한 파일에 모음)로 관리합니다. 자세한 도입 범위는 아래 "서버 상태 관리(TanStack Query)" 절 참고.
- **API 레이어** (`src/services/api`):
  - `internal/client.ts` — `apps/api` 호출용 공용 axios 인스턴스(`baseURL: /api`). `sessionStorage`의 bearer 토큰을 주입하고, 실패는 그대로 넘깁니다. 세션 만료는 `src/services/cache/queryClient.ts`가 처리합니다: 로그인 사용자 조회(`authKeys.me`)가 401일 때만(다른 요청의 401은 무시) 토큰과 재생 큐를 비우고 로그인 모달을 다시 엽니다 — 모든 요청 실패마다 전역 로그아웃되는 것을 막기 위한 의도된 좁은 범위입니다. `src/services/api`는 화면과 캐시를 모르게 둡니다(스토어·쿼리 키·컴포넌트를 가져오면 lint가 막는다).
  - `internal/*.ts` — 백엔드 도메인당 하나씩, `@repo/dto` 타입을 사용하는 `internalClient`의 얇은 래퍼.
  - `itunes/`, `youtube/` — 서드파티 음악 검색. 두 함수는 같은 모양입니다(`{ keyword, signal }`을 받아 결과 배열을 돌려주고, 개수·국가는 각자 정한다). YouTube는 API 키를 숨기는 Next 서버의 프록시(`/youtube/search`)를 거치고, iTunes는 키가 없어 브라우저에서 바로 부릅니다. 모양을 맞추려고 iTunes를 서버로 거치게 하지 마세요. 모든 사용자의 검색이 서버 한 곳에서 나가 Apple의 호출 한도(분당 약 20회)에 금방 닿습니다. 받은 결과는 `src/mappers/*ToMusic.ts`로 앱 내부 `Music` 형태로 정규화합니다.
  - `app/youtube/search/route.ts`, `app/auth/google/**/route.ts` — 서버 사이드 프록시/콜백 역할을 하는 Next.js route handler(프로바이더 시크릿과 `INTERNAL_API_URL` 기반 SSR 호출을 클라이언트에 노출하지 않기 위함). route handler는 `app/api` 아래에 두지 않습니다. `/api/*`는 NestJS의 주소라, 같은 주소를 두 서버가 나눠 쓰면 개발에서는 한쪽이 가려지고(`next.config.js`가 `/api/*`를 NestJS로 넘기지만 Next의 라우트가 먼저 잡힌다) 운영 앞단은 예외를 따로 둬야 합니다.
- **플레이어**: YouTube iframe API, iTunes 미리듣기를 아우르는 멀티 프로바이더 재생을 `hooks/player/*`와 `stores/usePlayerStore.ts` 뒤로 통합하고, `mappers/*`가 각 프로바이더의 트랙 형태를 플레이어/큐에 도달하기 전에 하나의 `Music` 타입으로 정규화합니다. YouTube 정책(보이지 않는 플레이어로 재생 금지) 때문에 모바일(lg 미만)에서는 YouTube 곡을 풀 플레이어가 열린 상태에서만 재생합니다. 재생이 시작되면 풀 플레이어를 열고, 사용자가 닫으면 일시정지합니다(`hooks/player/useYouTubeVisiblePlayback.ts`). 플레이어 UI를 바꿀 때 iframe이 숨겨진 채 재생되는 경로가 생기지 않게 하세요.
- **Auth 분리**: 서버에서만 도는 로그인 코드(`app/auth/google/google-oauth.ts`: PKCE, Google 인가 주소, 토큰 교환)와 브라우저 코드(`hooks/useAuthMe.ts`, `components/layout/AuthLoginQueryHandler.tsx`) — 이 경계를 지켜야 합니다. 서버 코드는 route handler에서 실행되며 `INTERNAL_API_URL`을 사용하고, 브라우저 코드는 `API_BASE_URL` / axios client를 사용합니다. 서버 코드를 `src/`의 브라우저 코드에서 가져오지 마세요. 둘이 함께 쓰는 값(로그인 실패를 알리는 쿼리 이름, 토큰을 넘기는 해시 이름)은 `constants/auth.ts`에 둡니다.

## 프론트엔드 구현 패턴 (`apps/web`)

### 컴포넌트 구현 패턴

- `components/{domain}/` 폴더마다 `index.ts` 배럴 파일로 재export합니다 (`archive`, `feed`, `layout`, `noti`, `player`, `playlist`, `post-card`, `post-detail`, `privacy-consent`, `profile`, `profile-posts-feed`, `search`, `sidebar`). 다른 폴더에서 컴포넌트를 가져올 때는 개별 파일 경로가 아니라 배럴(`@/components/post-card` 등)을 통해 import하세요. `src/modals`에는 배럴이 없습니다. 모달은 `ModalContainer`만 불러오고, 배럴로 묶으면 열 때 받는 의미가 없어집니다.
- 도메인 폴더의 맨 위에는 다른 폴더가 가져다 쓰는 컴포넌트(그 폴더의 `index.ts`가 내보내는 것)를 두고, `partials/` 같은 하위 폴더는 만들지 않습니다. 하위 폴더에 넣으면 바깥에서 쓰는 것인지 안에서만 쓰는 조각인지 이름으로 알 수 없습니다. 폴더의 최종 컴포넌트(그 폴더가 그리는 화면)는 폴더 이름과 같게 짓습니다(`archive/Archive`, `feed/Feed`, `noti/Noti`, `player/Player`, `post-card/PostCard`, `post-detail/PostDetail`, `privacy-consent/PrivacyConsent`, `profile/Profile`, `profile-posts-feed/ProfilePostsFeed`, `search/Search`). 여러 화면이 가져다 쓰는 부품만 모은 폴더(`layout`, `playlist`)에는 최종 컴포넌트가 없습니다. 폴더를 열면 어느 파일이 최종 컴포넌트인지 이름으로 보이고, 같은 폴더가 함께 내보내는 것은 다른 폴더도 쓰는 부품입니다(`post-card`의 `PostHeader`·`PostMedia`는 상세도 쓴다). 다른 주소로 여는 화면은 폴더를 나눕니다(프로필 `profile`과 그 사람의 게시물 피드 `profile-posts-feed`). 조각을 따로 파일로 나누는 것은 셋 중 하나일 때입니다: 두 곳 이상에서 쓴다, 그것만 따로 테스트한다(`noti/NotiItem`, `sidebar/MenuButton`), 부모 파일이 한 번에 읽기 버거울 만큼 길고(대략 200줄 넘음) 조각은 props만 보고 이해된다(`sidebar/Drawer`). 셋 다 아니면 쓰는 컴포넌트 파일의 아래쪽에 함수로 둡니다(`archive/Archive.tsx`의 `PlaylistItem`). 따로 테스트해서 파일로 둔 조각은 `index.ts`로 내보내지 않고 쓰는 파일이 직접 가져옵니다(`post-card/PostActions`). 파일을 나눌 때마다 import, props 타입, 파일 사이를 오가는 일이 늘고, 한 곳에서만 쓰는 조각이 폴더 맨 위에 진입점과 나란히 있으면 어느 것이 그 폴더의 컴포넌트인지 보이지 않습니다.
- 모달은 `src/modals`에 파일 하나로 둡니다(`modals/LoginModal.tsx`). 모달의 조각도 위의 세 기준을 따릅니다. 그 모달만 쓰고 따로 테스트하지 않는 조각은 같은 파일 아래쪽에 함수로 두고(`ContentWriteModal`의 표지와 고른 곡 목록), 다른 화면도 쓰는 조각은 `components`의 도메인 폴더에 둡니다: 곡 고르기 `search/MusicPicker`, 제목 편집 `playlist/PlaylistTitleForm`, 약관 동의 `privacy-consent/PrivacyConsentForm`. 모달마다 폴더를 만들지 않습니다. 그 모달만 쓰는데 따로 테스트해서 파일로 둔 조각이 여럿이면, 모달이 그리는 화면까지 `components`의 한 폴더에 모으고 모달 파일은 모달 값을 읽어 그 화면을 그리기만 합니다(게시글 상세: `post-detail/PostDetail`과 본문·좋아요·댓글 입력, 공유 링크로 상세를 여는 `SharedPostDetailOpener`). 화면은 모달 파일에, 조각은 `components`에 두면 어느 쪽을 열어도 상세의 절반만 보입니다.
- export되는 최상위 컴포넌트는 `interface {ComponentName}Props`를 쓰는 경향이 있고(`PostCardProps` 등), 내부 보조 컴포넌트는 `type Props = {...}`를 쓰는 경향이 있습니다. 컴포넌트는 `export default function ComponentName(...)` 형태가 기본입니다.
- 화면을 그리기 전에 `src/ui`에 맞는 부품이 있는지 먼저 봅니다. 여기에는 앱의 데이터(스토어, 쿼리, 로그인 여부)를 모르는 부품만 두고, 부품 하나는 파일 하나로 씁니다(부품마다 같은 이름의 `.module.css`가 옆에 있다. 부품마다 폴더나 배럴을 만들지 않고 `@/ui/Menu`처럼 파일에서 바로 가져온다). 로그인 안내 화면처럼 스토어를 쓰는 것은 `layout` 같은 도메인 폴더에 둡니다. `src/ui`에서 `components`·`modals`·`stores`·`services`를 가져오면 lint가 막습니다.
  - `TextField`: 이름표가 있는 입력칸. 한 줄은 `input`, `rows`를 주면 `textarea`입니다. 글자 수가 넘친 것처럼 고쳐야 할 것은 `error`에 주면 칸 아래에 보이고 스크린리더도 읽습니다(길이 문구는 `utils/textLength.ts`의 `getLengthError`). 문구가 있으면 저장 버튼을 끕니다.
  - `SearchField`: 검색 입력칸(`TextField`와 같은 테두리). 곡을 골라 담는 검색은 이 입력칸 아래에 `search/MusicPickerResults`를 둡니다.
  - `StateMessage`: 비어 있음, 조회 실패(`onRetry`), 로그인 필요, 검색 전의 안내. 받는 동안에는 `LoadingSpinner`. 조회 실패를 "없습니다"로 보여 주지 않게, 비어 있음은 실패가 아닐 때만 그립니다.
  - `LoadMore`: 세로 목록 끝에 두면 이어서 받습니다. 실패하면 저절로 다시 부르지 않고 다시 시도 버튼을 보여 줍니다(`useInfiniteQuery`의 `isFetchNextPageError`를 준다). 홈 피드의 가로 선반에는 `direction="horizontal"`로 둡니다. 서버의 목록 응답은 모두 `CursorPageDto`(`items`, 다음 페이지가 있을 때만 `nextCursor`)이고, 커서로 이어 받는 조회 훅은 첫 페이지·다음 커서를 정하는 `cursorPageOptions`를 `utils/cursorPage.ts`에서 가져옵니다. 응답 모양을 바꾸는 코드를 `services/api`나 `services/cache`에 두지 않습니다. 홈 피드 선반은 선반 목록이 준 첫 페이지로 시작하고(`initialData`) 그 다음부터 이어 받습니다(`services/cache/feed.ts`의 `useFeedShelf`).
  - `ListRow`: 곡·사용자 목록의 한 줄. `ul` 안에 두고, 누르는 동작은 `onClick`, 끝의 버튼은 `after`에 줍니다. 버튼 영역과 `after`가 나뉘어 있어 `stopPropagation`이 필요 없습니다. 다른 화면으로 가는 줄(사용자 목록)은 `href`를 주면 링크가 되어 새 탭으로도 열 수 있고, 함께 준 `onClick`(모달 닫기)은 앱 안에서 이동할 때만 불립니다. 끌어서 옮기는 줄(`draggable`)의 손잡이는 `ListRow`가 그립니다.
  - `Avatar`(프로필 사진), `AlbumCover`(곡의 작은 표지. 상세 머리의 큰 표지는 `next/image`), `Slider`(재생 위치·볼륨. 막대 어디를 눌러도 그 자리로 가고 키보드로도 옮긴다), `Checkbox`, `FilterTabs`(검색 대상처럼 하나만 고르는 버튼 묶음), `Menu`(더보기 메뉴. 바깥 클릭, Escape, Tab으로 닫기와 여는 방향을 맡는다), `ResizeHandle`(패널 가장자리를 끌어 너비를 바꾸는 막대. 플레이어 패널과 사이드 드로어).
- 누를 수 있는 것은 `button`이나 `a`로 그립니다. `div`에 `onClick`만 달면 키보드와 스크린리더로 쓸 수 없습니다. 안에 다른 버튼이 있는 행은 행을 덮는 버튼을 따로 둡니다(`noti/NotiItem.tsx`, `archive/Archive.tsx`의 `PlaylistItem`).
- 로그인해야 하는 동작(보관함, 글쓰기, 내 프로필) 앞에서는 `hooks/useAuthMe.ts`의 `useRequireLogin`을 부릅니다. 로그인하지 않았으면 로그인 창을 열고, 로그인 정보를 받는 중이면 받을 때까지 기다렸다가 정합니다(받기 전에 누른 로그인한 사람에게 로그인 창을 띄우지 않고, 누른 것을 버리지도 않는다). 로그인한 사용자의 id를 돌려주므로 내 프로필로 갈 때는 그 값을 씁니다. `isAuthenticated`를 보고 로그인 창을 직접 열지 마세요. 곡을 보관함에 담거나 곡으로 글쓰기를 여는 것은 `hooks/useMusicActions.ts`의 `addToArchive`·`openWriteModal`을 씁니다(로그인 확인, 곡 등록, 사용 기록을 함께 맡는다). 곡 등록(`POST /music`)도 로그인해야 하므로, 로그인하지 않은 사람이 검색 결과를 재생하면 등록하지 않고 그대로 재생합니다(`addMusicToPlayer`. 게스트의 재생 큐는 서버에 저장하지 않아 DB의 곡이 아니어도 된다). 로그인 창 없이 로그인했는지만 정할 때는 `useWaitForLogin`을 씁니다(받는 중이면 기다린다).
- 순서를 바꾸는 목록은 위·아래 버튼을 `src/ui/ListRowControls`로, 끌어서 놓기를 `hooks/useDragReorder.ts`로 만들고, 실제로 옮기는 계산과 중복 제거는 `utils/list.ts`(`moveItem`, `uniqueById`)를 씁니다(재생 목록, 플레이리스트 상세, 글쓰기).
- 고치기 시작할 때 폼을 그리고 끝나면 치웁니다(`PlaylistTitleForm`, `PostDetailEditForm`, `ProfileEditForm`). 폼이 그려질 때 지금 값으로 시작하므로 초깃값을 맞추는 코드나 편집 상태를 다루는 훅이 필요 없습니다. 모달 안의 폼이 Escape로 취소되면 `stopPropagation`으로 모달이 함께 닫히지 않게 합니다.
- 열린 것을 바깥 클릭으로 닫을 때는 `hooks/useOutsideMouseDown.ts`를 쓰고 `document` 리스너를 직접 쓰지 마세요.
- React Compiler가 켜져 있어(`next.config`의 `reactCompiler`) 컴포넌트와 훅의 값·함수·요소를 알아서 기억합니다. `memo`·`useMemo`·`useCallback`은 쓰지 않습니다. 예외는 컴파일러가 기억하지 못하는 곳입니다. `.map()` 콜백이나 그리기 함수 안에서 만든 요소는 부모가 다시 그릴 때마다 새로 만들어지므로, 부모가 글자 입력마다 다시 그리는데 항목이 많은 목록은 `memo`로 감싸고 이유를 주석으로 적습니다(`search/UserSearchResults`, `search/Search`의 `MusicSearchResults`). 컴파일러가 함수를 건너뛰거나 넓게 기억하면 아무 경고 없이 다시 그리기가 늘어나므로 세 가지를 지킵니다. 그리는 중에 ref를 읽거나 쓰지 않습니다(`xRef.current = x` 대신 값을 그대로 넘긴다). 훅을 하나도 부르지 않는 `use*` 함수는 컴파일러가 훅으로 보지 않으니, 함수를 돌려주기만 하는 훅을 따로 두지 않고 부르는 훅 안에 씁니다. 함수 안에서 객체의 속성을 조건부로 읽으면 객체 전체에 기대게 되므로, 자주 바뀌는 객체(재생 위치)의 속성은 함수 밖에서 꺼내 둡니다(`hooks/player/useItunesHook.ts`의 `durationMs`). 지금 컴파일러가 건너뛰는 함수는 없지만, lint는 아직 이것을 잡지 못합니다(#352).
- 스타일은 CSS Modules로 씁니다(Tailwind 클래스에서 모두 옮겼다). 컴포넌트·모달은 같은 폴더의 `*.module.css`, 라우트는 그 파일 옆(`app/layout.module.css`, `app/setting/page.module.css`)에 일반 CSS로 쓰고(`@apply` 없이, 색은 `var(--color-*)`) Tailwind 클래스를 쓰지 않습니다(`ListRow`의 `group`은 스타일 없이, 줄에 올렸을 때 안쪽을 바꾸는 모듈이 `:global(.group):hover`로 찾는 표시라 남긴다: `PlaylistDetailModal`의 표지 위 재생 표시). 변형과 상태는 속성으로 넘겨 CSS가 봅니다(`data-variant`, `data-size`, `aria-pressed`). 층(z-index)은 `constants/modal.ts`의 숫자를 `style`로 줍니다. 바깥에서 준 클래스가 부품의 규칙을 늘 이기도록 층을 나눕니다: 부품 자신의 규칙은 `@layer components.ui`, 부품이 다른 부품에 넘기는 클래스(`SearchField`가 지우기 버튼에 주는 자리, `LoadMore`가 스피너에 주는 높이)와 `components`·`modals`·`app`의 화면이 쓰는 규칙(`archive/Archive.module.css`)은 `@layer components`입니다. 같은 층끼리는 파일이 로드되는 순서로 정해져 빌드마다 달라질 수 있으므로, `components`의 컴포넌트는 자기 규칙과 같은 속성을 바깥 클래스로 받지 않습니다(플레이리스트 표지는 위치를 받지 않는다). 층 밖에 두면 어느 층의 규칙보다도 이기므로, `globals.css`의 요소 규칙(버튼 커서)은 `@layer base`에 둡니다. 바깥 클래스는 부품의 `:hover` 같은 상태 규칙까지 이기므로, 바깥에서 배경을 주면 올렸을 때의 배경도 함께 줍니다(`ContentWriteModal`의 고른 곡). 컴포넌트도 자기 바깥 여백을 두지 않고, 놓는 쪽이 `gap`으로 간격을 정합니다(`post-card/PostCard`가 머리·사진·아래 칸 사이를, 상세 모달이 머리 아래를 정한다). `:hover`는 `@media (hover: hover)` 안에, 줄 높이는 `1.25rem`처럼 정확한 길이로 씁니다(`calc(1.25 / 0.875)`는 프로덕션 빌드가 소수로 줄여 1/64px 어긋난다). `globals.css`의 `@theme static`은 CSS 모듈에서만 쓰는 색 변수가 출력에서 빠지지 않게 합니다. jsdom은 CSS를 적용하지 않으므로, 옮긴 뒤에는 브라우저에서 바꾸기 전과 계산된 스타일을 비교합니다.
- 상태에 따라 모양이 바뀌면 클래스를 조합하지 않고 속성을 줍니다(`data-open`, `data-active`, `data-read`). 화면 폭에 따라 숨기고 보이는 것도 클래스가 아니라 모듈의 `@media`로 씁니다(`player/MiniPlayerBar`). 색은 `app/globals.css`의 `@theme`에 있는 이름만 씁니다. 없는 이름(`var(--color-secondary)`)을 써도 오류 없이 무시돼 눈에 띄지 않습니다. `globals.css`가 Tailwind를 아직 들여오는 것은 기본 초기화(preflight)와 `@theme`의 변수 때문입니다.
- 화면 위에 뜨는 대화상자(모달, 확인창)는 `src/ui/ModalShell`로 그립니다. 모달은 제목(`title`), 크기(`size`), 배경을 눌러 닫을지(`closeOnBackdrop`), 내용만 넘기고, 배경·패널(테두리, 그림자, 등장 효과, 최대 높이)·제목줄(제목과 닫기 버튼)·층(z-index)은 `ModalShell`이 정합니다. 모달마다 배경이나 패널 클래스를 따로 쓰지 마세요. 좁은 화면에서 아래에서 올라오는 시트는 `src/ui/MobileBottomSheet`입니다(모바일 검색, 게시글 상세의 댓글). 층(z-index)은 `constants/modal.ts`에서만 정합니다(모바일 알림 화면 < 하단 내비 < 시트·풀 플레이어 < 모달 < 토스트). 모달은 시트보다 위라서 검색 시트에서 연 보관함 저장 모달이 시트에 가려지지 않습니다.
- 대화상자의 안쪽은 Base UI(`@base-ui/react`)입니다: `ModalShell`은 `Dialog`, `MobileBottomSheet`와 `MobileNotiOverlay`는 `Drawer`. 포커스를 안에 가두고 닫을 때 돌려주는 일, 뒤의 화면을 스크린리더에서 숨기는 일, 밀어서 닫기와 목록 스크롤의 구분을 맡깁니다. 이 세 파일 밖에서 Base UI를 직접 쓰지 마세요. 메뉴·탭·체크박스는 직접 만든 부품으로 충분해 쓰지 않습니다. 모바일과 데스크톱 모양이 다른 대화상자는 둘 다 그려 CSS로 가리지 말고 `useIsMobile`로 하나만 그립니다(가려진 쪽도 포커스를 가둡니다). 풀 플레이어는 YouTube iframe이 들어 있어 옮겨 그리면 재생이 끊기므로 Base UI로 바꾸지 않습니다.
- `next/image`를 `fill`로 그릴 때는 그려지는 폭을 `sizes`로 적습니다(`sizes="40px"`). 없으면 브라우저가 화면 폭만 한 이미지(최대 3840px)를 받습니다. lint가 막습니다.
- 버튼은 `src/ui/Button`으로 그립니다. 모양(색, 테두리, 모서리, 높이, 글자와 아이콘 크기, 올렸을 때의 반응)은 `variant`(primary·secondary·danger·ghost·link)와 `size`(글자가 있으면 sm·md·lg, 아이콘만 있으면 icon-sm·icon·icon-lg)로 고르고, `className`에는 자리와 크기(`flex-1`, `w-full`, 위치, 보이고 숨기기)만 줍니다. 화면마다 모양을 덮어쓰면 다시 제각각이 됩니다. 버튼과 옆의 것 사이 간격은 버튼에 여백으로 주지 않고 둘을 담은 부모가 정합니다(`gap`. 세로로 쌓을 때 버튼이 줄 전체로 늘어나지 않게 하려면 버튼에 `align-self: flex-start`를 준다: `profile-posts-feed/ProfilePostsFeed`). 버튼에 주면 놓이는 자리마다 `className`이 붙고 부모의 배치가 바뀔 때 자식마다 고쳐야 합니다(`mt-4 md:mt-0`). 글줄 안의 버튼(`inline-flex`)에 준 위 여백은 줄 높이와 겹쳐 있어서, 여백만 부모로 옮기면 버튼이 내려갑니다. 부모를 `flex`로 바꿉니다. 아이콘만 있는 버튼은 `aria-label`이 없으면 타입 검사가 막고, 그 이름이 마우스를 올렸을 때의 안내(`title`)로도 보이므로 `title`을 따로 적지 않습니다(다른 문구를 보여 줄 때만 줍니다). 요청 중에는 `isLoading`을 줍니다(문구를 바꿔 보여 줄 때만 `loadingText`). 버튼처럼 생기지 않은 것은 `Button`을 쓰지 않습니다: 목록 행·탭·메뉴 항목·아바타, 사이드바와 하단 탭, 게시글의 좋아요·댓글·공유 아이콘, 이미지 위에 얹은 재생 버튼, 목록 행 안의 위·아래·빼기 버튼(곡 목록은 `src/ui/ListRowControls`로 그립니다).

### 상태 관리 방식 (Zustand)

- 파일당 스토어 1개, `stores/use{Domain}Store.ts` 네이밍. `State`/`Actions` 인터페이스를 분리 정의한 뒤 교집합 타입(`type XxxStore = XxxState & XxxActions`)으로 합쳐 `create<XxxStore>((set, get) => ({...}))`를 호출하는 형태를 따르세요 (`stores/usePlayerStore.ts` 참고).
- `persist`/`devtools` 등 zustand 미들웨어는 쓰지 않습니다 — 새 스토어도 순수 `create()`만 씁니다(#54에서 검토). 새로 고친 뒤에도 남아야 하는 값은 값마다 남기는 곳이 다릅니다: 로그인한 사용자의 재생 큐는 서버(`hooks/player/useQueueSync.ts`), 게스트의 재생 큐는 탭마다 sessionStorage(`hooks/player/useGuestQueueSession.ts`), 볼륨과 드로어 너비는 localStorage(`hooks/player/useVolumePersistence.ts`, `hooks/useResizable.ts`). `persist`는 스토어 하나에 저장소 하나라 같은 플레이어 스토어 안에서 이렇게 나누기 어렵고, 로그인한 사용자의 큐까지 브라우저에 남기면 서버 큐를 받을 때 합쳐져서 다른 기기에서 지운 곡이 되살아납니다. 브라우저 저장소의 값은 마운트한 뒤에 읽습니다(첫 렌더부터 읽으면 서버가 그린 화면과 어긋납니다). `localStorage`·`sessionStorage`를 직접 부르지 말고 `utils/storage.ts`(`readStorage`, `writeStorage`, `removeStorage`)를 씁니다. 쿠키를 모두 막은 브라우저는 저장소 이름에 접근하는 것만으로 예외를 내서, 직접 부르면 앱 전체가 오류 화면이 됩니다. `devtools`는 스토어가 셋뿐이고 스토어마다 테스트가 있어 들이지 않았습니다.
- zustand는 **서버에 없는 전역 UI 상태**에만 씁니다. 지금 스토어는 셋입니다: 모달(`useModalStore`), 재생과 재생 큐(`usePlayerStore`), 모바일 알림 오버레이(`useNotiOverlayStore`). 서버에서 온 값은 스토어에 두지 않습니다. 로그인한 사용자는 쿼리 캐시(`authKeys.me`)에 있고, 좋아요/댓글수/본문처럼 여러 화면이 같은 값을 보여야 하면 `postKeys.detail` 캐시로 맞춥니다(`services/cache/post.ts`의 `usePostCacheSync`, `useTogglePostLike`). 게시글 삭제처럼 "다른 화면에 알려야 하는 변경"도 스토어 신호가 아니라 변경 훅의 캐시 무효화로 전합니다(`useDeletePost`). 폼 입력값 등 컴포넌트 로컬 상태는 `useState`로 두고, 저장할 때 변경 훅을 부릅니다(`components/profile/ProfileInfo.tsx`).
- 스토어를 읽는 방법은 둘입니다. 컴포넌트와 훅은 선택자로 필요한 값 하나만 구독합니다(`useModalStore((s) => s.openModal)`). 선택자 없이 `useModalStore()`로 부르면 스토어의 어떤 값이 바뀌어도 다시 그려지므로 쓰지 않습니다(lint가 막습니다). 값이 여러 개 필요하면 선택자를 여러 번 부릅니다. React 밖(`queryClient.ts`의 세션 만료 처리)이나, 이벤트 핸들러·effect 안에서 그 순간의 값만 필요할 때는 `useModalStore.getState()`로 구독 없이 읽습니다.
- 패널이 열려 있는지는 그 패널을 여는 곳과 그리는 곳이 같은 컴포넌트면 그 컴포넌트의 `useState`에 둡니다(데스크톱 검색·알림 드로어는 `Sidebar`, 모바일 검색 시트는 `MobileBottomNav`). 둘이 떨어져 있을 때만 스토어에 둡니다(모바일 알림 오버레이: `Header`의 종 버튼이 열고 `MobileNotiOverlay`가 그린다). 데스크톱과 모바일의 패널 상태는 하나로 합치지 않습니다. 두 레이아웃은 CSS로 가려질 뿐 함께 마운트돼 있고 닫는 규칙이 달라서(데스크톱은 바깥 클릭과 Escape, 모바일은 뒤로가기와 경로 이동), 합치면 가려진 쪽의 리스너가 보이는 쪽 패널을 닫습니다.
- 화면 위에 뜨는 것(모달, 확인창, 모바일 검색 시트·알림 오버레이, 풀 플레이어)을 뒤로가기와 Escape로 닫는 처리는 `hooks/useCloseOnBackOrEscape.ts` 하나를 씁니다. `ModalShell`과 `MobileBottomSheet`가 안에서 부르므로 모달마다 부르지 않습니다. 새로 뜨는 화면을 만들 때 `popstate`·`keydown` 리스너와 `history.pushState`를 직접 쓰지 마세요. 여러 개가 겹쳐 열려 있으면(검색 시트 위의 모달) 맨 나중에 연 것만 닫습니다. Base UI도 Escape를 듣지만 `dismissWith`로 이 훅에 넘깁니다. 뒤로가기가 아닌 방법으로 닫아 남은 히스토리 항목은 다음에 열 때 다시 쓰고, 뒤로가기로 지나갈 때 건너뜁니다(#327). 데스크톱 드로어는 히스토리를 쌓지 않으므로 `Sidebar`가 따로 처리하되, 위에 뜬 것이 있으면(`hasOpenLayer`) 양보합니다.
- 모달은 한 번에 하나만 띄웁니다. `openModal`은 열려 있던 모달을 바꿔 끼우고, 모달 안에서 다른 모달이나 확인창(`src/ui/ConfirmOverlay`)을 또 띄우지 않습니다. 겹쳐 띄우면 어느 쪽이 위에 올지 z-index를 맞춰야 하는데, 플레이리스트 상세의 삭제 확인창이 모달 뒤에 그려져 삭제할 수 없었습니다. 그래서 좋아요한 사람 목록은 게시글 카드의 좋아요 수에서 열고(`LikedUsersModal`), 플레이리스트 삭제는 보관함 목록의 메뉴에서만, 게시글 삭제는 카드의 메뉴에서만 합니다. 한 번 더 묻는 것은 `ConfirmOverlay` 하나로 합니다(토스트로 묻지 않습니다).
- 모달에 넘기는 값은 `stores/useModalStore.ts`의 `ModalPropsByType`에 모달 종류별로 정의합니다. `openModal`은 그 종류에 맞는 값만 받고, 모달은 `useModalProps(MODAL_TYPES.X)`로 읽습니다(`modalProps`를 `as`로 캐스팅하지 않습니다). 서버 데이터는 id만 넘기고 모달이 그 id로 쿼리 캐시를 읽습니다. 게시글 같은 객체를 넘기면 캐시와 따로 노는 복사본이 되어, 다른 곳에서 고친 값이 모달에 보이지 않습니다. 다른 파일에 있는 하위 컴포넌트는 id를 받아 쿼리 훅으로 직접 읽고(`PostDetailBody`), 같은 파일의 조각에는 모달이 이미 받은 값을 props로 넘깁니다(`PlaylistDetailModal`의 `PlaylistSongs`. 아직 받지 못한 경우를 조각마다 다루지 않아도 된다). 모달 최상위에는 하위 컴포넌트끼리 나눠 써야 하는 화면 상태만 두고 props로 넘깁니다(게시글 상세는 댓글 목록과 입력 중인 댓글, 사용 기록. 글쓰기는 고른 곡과 표지 파일). 한 컴포넌트만 쓰는 상태는 그 컴포넌트가 가집니다. 같은 모달이 열린 채로 다른 값을 받으면 effect로 상태를 하나씩 비우지 않고 `key`를 바꿔 새로 그립니다(게시글 상세, 글쓰기). 하위 컴포넌트가 가진 상태까지 함께 처음으로 돌아갑니다. 조회와 화면 상태를 한 훅에 모아 Context로 내려 주지 않습니다. 그러면 값을 옮기기만 하는 결과 타입과 Context가 생기고, 값 하나를 더할 때 고칠 곳이 셋이 됩니다(#332). 새 모달을 추가하면 `MODAL_TYPES`와 `ModalPropsByType`에 함께 넣고, `ModalContainer`에서 `lazy`로 불러옵니다(열 때 받아 첫 화면 JS를 늘리지 않는다).

### 서버 상태 관리 (TanStack Query)

- `@tanstack/react-query`가 도입되어 있습니다. `QueryClientProvider`는 `app/Providers.tsx`에서 앱 전체에 하나만 마운트됩니다(레이아웃은 서버 컴포넌트라 `QueryClient`를 직접 넘길 수 없어 이 클라이언트 파일을 거친다). 쿼리 기본값(`staleTime`), mutation 실패 알림, 세션 만료(로그인 사용자 조회의 401) 처리는 `src/services/cache/queryClient.ts`의 `createQueryClient`에 있고, 테스트도 같은 함수로 클라이언트를 만듭니다. mutation 실패 토스트는 이곳에서 한 번만 띄우므로, 훅에서는 문구만 `meta.errorMessage`로 정하고(사용자가 직접 하지 않은 요청은 `meta.silent`) 컴포넌트에서 따로 실패 토스트를 띄우지 마세요.
- **어디에 두나**: 서버 데이터를 읽고 바꾸는 훅(`useQuery`·`useMutation`·`useInfiniteQuery`)은 `src/services/cache/{entity}.ts`에 엔터티별로 한 파일씩 모읍니다(`playlist.ts`, `post.ts`, `follow.ts`, `profile.ts`, `user.ts`, `feed.ts`, `noti.ts`, `nowPlaylist.ts`, `privacy.ts`, `music.ts`, `auth.ts`). 화면은 이 훅을 쓰고 쓰기 API를 직접 부르지 않습니다. `src/hooks/`에는 화면 상태를 다루는 훅을 두고(입력 중인 글, 모달 열림, "이어 불러오기를 요청했는지" 등), 그 훅이 `services/cache`의 훅을 조합합니다(`hooks/post-detail/usePostCommentThread.ts`, `hooks/search/useUserSearch.ts`). `services/cache`가 `hooks`·스토어·컴포넌트를 import하지는 않습니다(lint가 막습니다. 세션이 끝났을 때 로그인 창을 열고 재생 큐를 비우는 `queryClient.ts`만 스토어를 쓴다). 조회 훅은 `useQuery`의 결과를 그대로 돌려줍니다(`usePostDetail`, `useLikedUsers`). `{ post, isLoading, error }`처럼 다시 포장하면 결과 타입과 오류 문구를 만드는 코드가 따로 생기고, "받은 것이 없을 때만 오류를 그린다" 같은 판단을 화면 대신 훅이 정하게 됩니다. 그 판단은 화면이 `data`·`isPending`을 보고 합니다. 요청 함수(`src/services/api/internal/*`)는 React 없이 두고, 전송 형식도 여기서 맞춥니다(글쓰기의 multipart와 JSON 문자열 필드는 `createPost`가 만들고, 화면은 `FormData`를 만들지 않는다). 테스트가 이 경계에서 요청을 바꿔 끼우고(`jest.mock('@/services/api/internal/post')`), React 밖의 코드도 부릅니다. 사용 기록을 모아 보내는 코드도 서버에 보내는 일이라 여기에 둡니다(`services/api/internal/log.ts`의 `enqueueLog`). 이 함수들은 브라우저용이라(`internalClient`가 상대 주소 `/api`와 sessionStorage 토큰을 쓴다) 서버에서는 부르지 않습니다. route handler가 하는 요청은 그 route handler 옆에 둡니다(`app/auth/google/google-oauth.ts`의 `googleExchange`).
- **쿼리 키**: 엔터티별 키 객체(`playlistKeys`, `postKeys`, `feedKeys`, `profileKeys` 등)로 `src/services/cache/queryKeys.ts` 한 파일에 모으고, 새 키도 이 파일에 추가합니다 — 문자열 배열을 훅 안에 직접 하드코딩하지 마세요. 키 객체마다 엔터티 전체를 가리키는 `all`과 구체적인 키 함수(`detail(id)` 등)를 두고, 배열은 `[엔터티, 종류, ...인자]` 순서로 만듭니다. 그래서 `all`이나 `[엔터티, 종류]` 접두사 하나로 관련 캐시를 한꺼번에 무효화할 수 있습니다. 같은 대상의 요청이 진행 중인지 확인하는 데 쓰는 mutation 키(`postKeys.like(postId)`, `userKeys.follow(userId)`)도 같은 파일에 둡니다.
- **변경 뒤 갱신**: 서버 데이터를 바꾼 뒤 갱신할 캐시는 `src/services/cache/queryKeys.ts`의 `invalidationTargets`에 변경별로 모아 두고, mutation 훅이 `src/services/cache/invalidateTargets.ts`로 실행합니다. 새 캐시를 추가하면 어떤 변경 뒤에 갱신돼야 하는지도 이 목록에서 함께 정하세요. 목록에서 빼고 훅이 따로 다루는 캐시는 그 이유를 목록의 주석에 적습니다(바뀐 플레이리스트 자신의 상세, 열려 있는 팔로우 목록, 응답 값으로 덮는 팔로우한 두 사람의 프로필, 고친 사람의 프로필과 로그인 사용자 캐시). 무효화는 화면에 떠 있고 조회가 켜진 쿼리만 바로 다시 받습니다. `enabled: false`로 구독만 하는 캐시(카드가 보는 게시글 상세, `usePostCacheSync`)는 무효화해도 다시 받지 않으므로, 응답에 담긴 값으로 고치거나 `fetchQuery`로 직접 받습니다.
- **단일 소스**: 서버에서 온 값은 쿼리 캐시가 렌더링의 유일한 소스입니다. `useState`로 복사해 두고 `useEffect`로 맞추지 마세요. 여러 화면이 같은 값을 보여 주면 같은 캐시를 보게 합니다(카드, 상세 모달, 프로필 격자는 `postKeys.detail`. 그래서 좋아요·댓글 뒤에 목록을 다시 받지 않는다). 한 값이 여러 캐시에 들어 있을 수밖에 없으면(팔로우 여부: 프로필, 팔로우 목록, 검색 결과) 변경 훅이 그 캐시들을 함께 고칩니다(`services/cache/follow.ts`). 다른 파일의 변경 훅이 캐시를 직접 고치면, 그 캐시의 모양 타입은 조회 훅이 있는 파일에서 내보내고 변경 훅이 그 타입을 씁니다(`services/cache/user.ts`의 `UserSearchPage`를 `services/cache/follow.ts`가 씀). 모양을 따로 적어 두면 한쪽만 바뀌어도 타입 검사가 잡지 못합니다.
- **낙관적 업데이트**: 누르는 즉시 반응해야 하는 곳에만 씁니다(좋아요, 댓글, 곡 순서, 알림 읽음·삭제). 나머지 변경은 버튼에 진행 중을 보이고(`isLoading`), 성공한 뒤 응답 값으로 덮거나 무효화합니다(팔로우는 응답의 상태로 프로필·목록·검색 결과를 덮는다). 쓸 때는 아래 순서를 지킵니다(`services/cache/post.ts`의 `useTogglePostLike`가 예시).
  1. `onMutate`에서 고칠 캐시의 진행 중인 조회를 먼저 취소하고(`cancelQueries`) 캐시를 고칩니다. 취소하지 않으면 늦게 끝난 조회가 고친 값을 옛 값으로 덮습니다. 아직 데이터가 없는(처음 받는 중인) 조회는 취소하지 마세요. 다시 받지 않아 로딩에서 멈춥니다.
  2. 실패하면(`onError`) 이 요청이 바꾼 값만 되돌립니다. 캐시 전체를 스냅샷으로 덮으면 그 사이 다른 변경이 고친 값까지 되돌아갑니다.
  3. 요청이 끝나면 서버 값으로 맞춥니다. 방법은 셋 중 하나입니다: 응답에 담긴 반영 직후의 값으로 덮기(좋아요 `LikeStateResDto`, 댓글은 서버가 만든 댓글), 다시 받기, 폴링(댓글, 알림).
  4. 같은 대상에 대한 요청이 겹치지 않게 막습니다. mutation에 `mutationKey`를 주고, 보내기 전에 `queryClient.isMutating`으로 확인합니다. 진행 중 여부는 요청을 보내는 순간 기록되므로 같은 틱의 연타와 다른 화면에서 누른 것까지 막고, 버튼의 진행 중 표시는 `useIsMutating`으로 여러 화면이 함께 봅니다. 이 확인은 변경 훅 안에 두고, 훅은 `{ 동작, isPending }`을 돌려줍니다(`toggleLike`, `renamePlaylist`, `sendComment`). 화면 상태 훅이 캐시 키를 보고 막지 않습니다. 보냈는지 알아야 하면 동작이 그 결과를 돌려줍니다(보내지 않은 댓글은 입력칸에 남긴다).
- **백그라운드 저장**(재생 큐, `services/cache/nowPlaylist.ts`): 사용자가 직접 하지 않은 저장은 실패를 알리지 않되(`meta.silent`) 멈추지도 않습니다. 실패하면 간격을 늘려 다시 시도하고, 그래도 안 되면 다음 기회(다음 변경, 주기적인 다시 받기)에 다시 합니다. 서버가 받은 값으로 통째로 바꾸는 저장이 이어질 수 있으면 mutation에 `scope`를 줘서 한 줄로 보냅니다. 동시에 보내면 늦게 끝난 옛 값이 서버 값을 정합니다. 저장된 값을 받기 전에는 저장하지 않습니다(받기 전의 로컬 값으로 저장된 값을 지우게 됩니다).
- **테스트**: `src/test-utils/QueryClientWrapper.tsx`의 `createTestQueryClient`로 앱과 같은 정책의 클라이언트를 만듭니다. 캐시가 바뀐 뒤 화면이 다시 그려지는 것은 한 틱 뒤라서, 누른 직후의 값은 `waitFor`로 확인합니다. 변경 훅의 테스트는 "어떤 캐시가 갱신 대상이 되는가"를 캐시 이름 목록으로 확인합니다(`services/cache/post.test.ts`의 `invalidatedCaches`).
- **외부 검색**(iTunes·YouTube)도 쿼리로 받습니다(`services/cache/music.ts`). `useState`+`useEffect`로 직접 조회하지 마세요. 같은 검색어의 결과는 다시 받지 않고(`staleTime: Infinity`), 실패하면 다시 보내지 않고 바로 알립니다. YouTube는 검색 한 번이 하루 할당량을 크게 쓰므로, 받은 결과를 페이지를 새로 열 때까지 남깁니다(`gcTime: Infinity`). 입력 기다리기·최소 글자 수·상태 판단은 화면 상태 훅이 맡습니다(`hooks/search/use*Search.ts`. 셋이 같은 규칙을 `useSearchTerm`에서 쓰고, 기다리는 시간과 최소 글자 수는 검색마다 `constants/search.ts`에 따로 둔다).

### API 호출 패턴

- `src/services/api/internal/{domain}.ts`마다 `internalClient`(`services/api/internal/client.ts`의 axios 인스턴스)를 감싼 함수를 export합니다. 함수명은 `get/create/update/delete/add/remove` 등 동사 접두사 + 도메인 명사(`getFeedShelves`, `createPost`, `addFollow`, `removeFollow`)로 짓고, 요청/응답 타입은 항상 `@repo/dto`에서 import하세요. 새 백엔드 엔드포인트를 연동할 때 이 패턴을 그대로 따르면 됩니다.
- 이 함수를 부르는 `useQuery`·`useMutation` 훅은 `src/services/cache/{entity}.ts`에 둡니다(위 "서버 상태 관리" 절). 좋아요 토글처럼 단순한 쓰기도 컴포넌트가 `services/api/internal` 함수를 직접 부르지 않고 그 훅을 씁니다(`components/post-card/PostCard.tsx`의 `useTogglePostLike`).
- 조회가 실패했을 때 mock 데이터로 대체하지 않습니다. 실제 오류가 가려집니다. 오류 문구와 다시 시도를 보여 주고, 이미 받은 데이터가 있으면 그 데이터를 그대로 둡니다(`components/search/MusicPicker.tsx`의 `MyPlaylists`, `modals/LikedUsersModal.tsx`, `components/post-detail/PostDetail.tsx`). 그리다가 난 오류는 `src/ui/ErrorScreen` 하나로 보여 줍니다. `app/error.tsx`는 페이지만 감싸므로, 루트 레이아웃에 붙은 것은 각자 오류 경계(`<ErrorBoundary FallbackComponent={ErrorScreen}>`)를 둡니다(사이드 드로어는 `Drawer`, 모바일 시트는 `MobileBottomSheet`, 모달은 `ModalContainer`). 그 밖의 레이아웃(헤더, 사이드바, 플레이어)에서 난 오류는 `app/global-error.tsx`가 받습니다. 없는 주소와 `notFound()`(지워진 게시글)는 `app/not-found.tsx`가 그립니다. 받는 동안 빈 객체(가짜 게시글 등)로 화면을 채우지 않습니다. 작성일이 1970년으로 나오는 것처럼 틀린 값이 보입니다. 받은 뒤에 그리고, 받는 동안에는 `LoadingSpinner`를 둡니다.
- 받는 동안에는 `src/ui/LoadingSpinner`에 무엇을 불러오는지 `label`로 적어 보여 줍니다(`label`을 주면 스크린리더도 읽는다). 화면 모양을 베낀 스켈레톤과 `loading.tsx`는 두지 않습니다. 페이지가 서버에서 기다리는 것이 없어 `loading.tsx`는 이동 중에 보이지 않았고, 스켈레톤은 실제 화면이 바뀔 때마다 함께 고쳐야 했습니다.

### ⚠️ 일관성 없는 패턴 (강제 규칙 아님, 참고용)

아래는 코드베이스에 두 가지 방식이 섞여 있어 "이렇게 해야 한다"고 단정할 수 없는 부분입니다. 새 코드를 작성할 때는 **수정하려는 파일과 같은 폴더/도메인에서 이미 쓰인 방식을 따르는 것**을 우선하고, 임의로 통일하려 하지 마세요(요청받지 않은 리팩터링에 해당).

- **Props 타입 선언**: `interface {ComponentName}Props`(약 30개 파일)와 `type Props = {...}`(약 21개 파일)가 혼용됩니다. 최상위 export 컴포넌트는 `interface`, 내부 보조 컴포넌트는 `type`을 쓰는 경향이 있지만 엄격히 지켜지진 않습니다.

## 컨벤션

- **파일명과 폴더명은 kebab-case**입니다 (`check-file/filename-naming-convention`, `folder-naming-convention` lint 규칙이 error로 강제), 예: `user.controller.ts`, `feed-source.interface.ts`. Next.js 예약 파일(`app/**/{page,layout,loading,error,...}.tsx`)은 예외입니다. 단, 이 kebab-case 규칙은 `packages/eslint-config/base.mjs`에서 `"**/*.{ts,js,json}"`에만 적용되고 **`.tsx` 파일은 대상에서 빠져 있어** `apps/web/src/components` 아래 컴포넌트 파일은 `PostCard.tsx`, `ListRow.tsx`처럼 컴포넌트명 그대로 PascalCase로 짓는 것이 실제 관례입니다.
- TypeScript 네이밍은 `packages/eslint-config/base.mjs`의 `@typescript-eslint/naming-convention`으로 강제됩니다: 변수는 `camelCase`/`PascalCase`/`UPPER_CASE`, 타입/클래스/인터페이스는 `PascalCase`(`I` 접두사 금지), boolean 변수는 `is`/`has`/`should` 접두사 필수.
- 화면 상태를 다루는 커스텀 훅은 `use{도메인}{동작}.ts`로 명명합니다. 한 도메인만 쓰는 훅은 `hooks/{domain}/`에 두고(`hooks/post-detail/usePostCommentThread.ts`, `hooks/player/useQueueSync.ts`. 폴더 이름은 `components`의 도메인 폴더와 같게), 도메인을 모르거나 여러 도메인이 쓰는 훅은 `hooks/` 바로 아래에 둡니다(`useIsMobile`, `useAutoResizeTextarea`, `useMusicActions`). 한 컴포넌트만 써도 컴포넌트 옆이 아니라 `hooks`에 둡니다. 도메인 폴더 안에 하위 폴더를 만들지 않고, 묶음(`index.ts`)을 두지 않아 훅은 늘 파일에서 가져옵니다(`@/hooks/player/useQueueSync`). 묶음이 있을 때는 묶음과 파일 두 길이 섞였고, 훅이 자기를 내보내는 묶음에서 다른 훅을 가져오는 순환이 생겼으며, 테스트가 묶음 전체를 바꿔 끼워 없는 함수 이름을 써도 타입 검사가 잡지 못했습니다. 서버 데이터를 읽고 바꾸는 훅은 파일을 나누지 않고 `services/cache/{entity}.ts` 한 파일에 이름 붙인 export로 모읍니다(`useTogglePostLike`, `useFollowList`). 훅 파일을 따로 두는 것은 두 곳 이상이 같은 것을 쓸 때(`useAuthMe`, `useMusicActions`)와, 쓰는 곳이 하나여도 브라우저·외부 API와 수명을 맞추는 코드라 따로 테스트할 때(`useYouTubePlayer`, `useGuestQueueSession`)입니다. 한 컴포넌트만 쓰면서 쿼리를 모아 이름만 바꿔 넘기거나, 쓰는 곳마다 다른 조각만 가져가는 훅은 만들지 않고 컴포넌트가 쿼리 훅을 직접 씁니다(알림 배지는 `useUnreadNotiCount`, 알림 화면은 `useNotiList`와 변경 훅). 이벤트 핸들러는 예외 없이 `handleXxx` 접두사를 씁니다(`handleToggleLike`, `handleOpenDetail` 등).
- 타입을 모아 두는 전역 폴더(`src/types`)는 없습니다. 타입은 그 값을 만들거나 쓰는 코드 옆에 둡니다. 서버와 주고받는 모양은 `@repo/dto`, 한 파일만 쓰면 그 파일 안, 한 도메인의 여러 파일이 쓰면 그 폴더의 `{domain}.types.ts`(`hooks/player/player.types.ts`, `hooks/search/search.types.ts`), 값과 함께 정의되는 타입은 그 값 옆입니다(`constants/sidebar.ts`의 `SidebarItemType`, `queryKeys.ts`의 `FollowListType`). 서버가 준 모양을 화면용 모양으로 옮겨 담는 타입을 만들지 않고 DTO를 그대로 그립니다(알림은 `noti/NotiItem.tsx`가 문구와 시각을 그릴 때 만든다). DTO에 이름이 없는 모양이 필요하면 웹에서 이름을 붙이지 말고 `@repo/dto`에서 내보냅니다(`CommentDto`). 훅의 반환 타입은 적지 않고 추론에 맡깁니다. 적어 두면 값 하나를 더할 때 반환문과 타입 두 곳을 고칩니다. 상수는 `UPPER_SNAKE_CASE`로 `constants/{domain}.ts` + `constants/index.ts` 배럴에 둡니다.
- DTO 변경은 `apps/api`나 `apps/web`에 임의로 중복 작성하지 말고 `packages/dto`에서 하세요 — 두 앱 모두 요청/응답/enum 타입을 `@repo/dto`에서 import합니다. DTO는 그 도메인의 `<domain>.dto.ts`에 더하고(DTO마다 파일을 만들지 않습니다), enum과 상수는 `<domain>.values.ts`에 둡니다. `*.values.ts`는 `*.dto.ts`를 import하지 않습니다. 글자 수 제한(닉네임, 소개, 댓글, 플레이리스트 제목과 소개=게시글 본문)도 `*.values.ts`에 한 번 두고 DB 열 길이, DTO 검증, 웹 입력칸이 함께 씁니다. 웹이 같은 값으로 저장 전에 막아서, 서버가 거절한 뒤의 토스트가 아니라 입력칸 아래 안내로 보여 줍니다. 새 파일을 만들면 `src/index.ts`에(값 파일은 `src/values.ts`에도) 한 줄을 더하세요.
- `AuthGuard` vs `AuthOptionalGuard`: 엔드포인트가 비로그인 요청을 반드시 거부해야 하는지, 아니면 로그인 시에만 개인화되는 식으로 자연스럽게 동작해야 하는지에 따라 선택하세요(예: 로그인 시 개인화되는 공개 피드).
