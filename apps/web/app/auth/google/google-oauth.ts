import crypto from 'crypto';

/**
 * Google 로그인 route handler(app/auth/google/route.ts, callback/route.ts)만 쓰는 서버 코드.
 * 브라우저 코드에서 가져오지 않는다(crypto, INTERNAL_API_URL을 쓴다).
 */

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';

const GOOGLE_SCOPES = ['openid', 'email', 'profile'] as const;

export const GOOGLE_COOKIE_KEYS = {
  PKCE_VERIFIER: 'google_pkce_verifier',
  OAUTH_STATE: 'google_oauth_state',
} as const;

export const GOOGLE_OAUTH_TMP_COOKIE_OPTIONS = {
  httpOnly: true,
  path: '/auth/google',
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 60 * 10, // 10분
} as const;

function base64UrlEncode(buffer: Buffer) {
  return buffer.toString('base64').replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

/** PKCE: 콜백에서 쓸 verifier와 Google에 보낼 challenge */
export function createPkcePair() {
  const verifier = base64UrlEncode(crypto.randomBytes(64));
  const hashed = crypto.createHash('sha256').update(verifier).digest();
  const challenge = base64UrlEncode(hashed);
  return { verifier, challenge };
}

type BuildGoogleAuthorizeUrlParams = {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  state: string;
  prompt?: 'consent' | 'select_account';
};

export function buildGoogleAuthorizeUrl(params: BuildGoogleAuthorizeUrlParams) {
  const url = new URL(GOOGLE_AUTH_URL);

  url.searchParams.set('client_id', params.clientId);
  url.searchParams.set('redirect_uri', params.redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', GOOGLE_SCOPES.join(' '));

  url.searchParams.set('state', params.state);
  url.searchParams.set('code_challenge', params.codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');

  /** refresh_token 필요 시만 offline 유지 */
  url.searchParams.set('access_type', 'offline');

  /** 기본은 prompt를 아예 넣지 않고 진행 */
  if (params.prompt) {
    url.searchParams.set('prompt', params.prompt);
  }

  return url.toString();
}

/**
 * Google 인가 코드를 앱 JWT로 바꾼다. 서버에서 부르므로 브라우저용 internalClient 대신
 * INTERNAL_API_URL로 백엔드를 직접 부른다.
 */
export async function googleExchange(args: { code: string; verifier: string }) {
  const backendUrl = process.env.INTERNAL_API_URL!;
  const res = await fetch(`${backendUrl}/auth/google/exchange`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });

  if (!res.ok) return { ok: false as const };

  const data = (await res.json()) as { appJwt: string };
  return { ok: true as const, ...data };
}
