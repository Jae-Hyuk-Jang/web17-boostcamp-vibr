import { nextJsConfig } from '@repo/eslint-config/next-js';

const QUERY_CLIENT_FILES = ['src/services/cache/queryClient.ts', 'src/services/cache/queryClient.test.ts'];

/** @type {import("eslint").Linter.Config[]} */
export default [
  ...nextJsConfig,

  // Next App Router reserved filenames must be lowercase (layout.tsx, page.tsx, etc.)
  {
    files: ['app/**/{layout,page,loading,error,global-error,not-found,template,default}.tsx'],
    rules: {
      'check-file/filename-naming-convention': 'off',
    },
  },

  // src/의 .ts 파일(훅/스토어/services/mappers/utils 등)은 export되는 심볼명과 맞춘
  // camelCase 파일명이 실제 컨벤션이라 kebab-case 대신 CAMEL_CASE로 검사
  {
    files: ['src/**/*.ts'],
    rules: {
      'check-file/filename-naming-convention': ['error', { '**/*.ts': 'CAMEL_CASE' }, { ignoreMiddleExtensions: true }],
    },
  },

  // CLAUDE.md에 문서화된 컴포넌트 합성 폴더 패턴(components/{domain}/{ComponentName}/*,
  // components/player/nowPlaying/ 같은 camelCase 폴더 포함)은 folder-naming-convention 검사에서 제외
  {
    files: ['src/components/*/*[A-Z]*/**/*.{ts,tsx}'],
    rules: {
      'check-file/folder-naming-convention': 'off',
    },
  },

  // app/ 라우트 그룹 (home), 동적 세그먼트 [id] 등 Next.js 예약 폴더 문법은 검사 대상에서 제외
  {
    files: ['app/**/*.{ts,tsx}'],
    rules: {
      'check-file/folder-naming-convention': 'off',
    },
  },

  // zustand 스토어는 선택자로 필요한 값만 구독한다. 선택자 없이 부르면 스토어의 어떤 값이 바뀌어도 다시 그려진다.
  {
    files: ['src/**/*.{ts,tsx}', 'app/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'CallExpression[callee.name=/^use[A-Z]\\w*Store$/][arguments.length=0]',
          message:
            '스토어 전체를 구독하지 마세요. useXxxStore((s) => s.value)처럼 선택자로 필요한 값만 구독합니다. 구독 없이 읽을 때는 useXxxStore.getState()를 씁니다.',
        },
        {
          selector: "JSXOpeningElement[name.name='Image']:has(JSXAttribute[name.name='fill']):not(:has(JSXAttribute[name.name='sizes']))",
          message: 'fill로 그리는 Image에는 sizes를 주세요(예: sizes="40px"). 없으면 브라우저가 화면 폭만 한 이미지(최대 3840px)를 받습니다.',
        },
      ],
    },
  },

  // src/ui는 앱의 데이터를 모르는 부품이다. 스토어나 쿼리를 쓰는 것은 components/{domain}에 둔다
  {
    files: ['src/ui/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^@/(components|modals|stores|services|mappers)(/|$)',
              message: 'src/ui의 부품은 앱의 데이터를 모릅니다. 값은 props로 받으세요.',
            },
          ],
        },
      ],
    },
  },

  // src/utils는 화면과 서버를 모르는 함수만 둔다. 로그처럼 서버에 보내는 코드는 services/api/internal, 화면 상태는 hooks에 둔다
  {
    files: ['src/utils/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^@/(components|modals|ui|stores|services|hooks)(/|$)',
              message:
                'src/utils에는 화면과 서버를 모르는 함수만 둡니다. 서버에 보내는 코드는 src/services/api/internal, 화면 상태를 다루는 코드는 src/hooks에 두세요.',
            },
          ],
        },
      ],
    },
  },

  // src/services/api는 요청만 한다. 요청이 실패했을 때 화면에서 할 일(로그인 창, 알림)은 queryClient.ts나 부른 쪽이 정한다
  {
    files: ['src/services/api/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^@/(components|modals|ui|stores|hooks|mappers|services/cache)(/|$)',
              message: 'src/services/api는 요청만 하고 화면과 캐시를 모릅니다. 실패했을 때 화면에서 할 일은 queryClient.ts나 부른 쪽에 두세요.',
            },
          ],
        },
      ],
    },
  },

  // src/services/cache는 서버 데이터를 읽고 바꾸는 훅과 그 캐시의 키·정책만 둔다. 화면 상태는 hooks가 이 훅을 조합해 다룬다
  {
    files: ['src/services/cache/**/*.{ts,tsx}'],
    ignores: QUERY_CLIENT_FILES,
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^@/(components|modals|ui|stores|hooks)(/|$)',
              message: 'src/services/cache는 화면 상태를 모릅니다. 화면 상태를 다루는 훅은 src/hooks에 두고, 그 훅이 cache의 훅을 조합하세요.',
            },
          ],
        },
      ],
    },
  },

  // queryClient.ts는 세션이 끝났을 때 앱이 할 일(로그인 창, 재생 큐 비우기)을 정하므로 스토어는 쓴다
  {
    files: QUERY_CLIENT_FILES,
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^@/(components|modals|ui|hooks)(/|$)',
              message: 'queryClient.ts는 스토어로만 화면에 알립니다. 컴포넌트·모달·훅은 가져오지 마세요.',
            },
          ],
        },
      ],
    },
  },

  // next.config.js는 브라우저가 아니라 Node(빌드 타임)에서 실행되므로 process 전역이 필요
  {
    files: ['next.config.js'],
    languageOptions: {
      globals: { process: 'readonly' },
    },
  },
];
