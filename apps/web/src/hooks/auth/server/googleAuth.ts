import { GOOGLE_AUTH_URL, GOOGLE_SCOPES } from '../config/google';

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
 * Google 인가 코드를 앱 JWT로 바꾼다. OAuth 콜백 route handler(서버)에서 부르므로 브라우저용 internalClient 대신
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
