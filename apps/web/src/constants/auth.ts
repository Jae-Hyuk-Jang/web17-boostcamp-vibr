export const APP_ACCESS_TOKEN_HASH_KEY = 'appJwt';
export const APP_ACCESS_TOKEN_STORAGE_KEY = 'appJwt';

/** Google 로그인에 실패하면 콜백(서버)이 이 쿼리로 홈에 돌려보내고, AuthLoginQueryHandler(브라우저)가 읽어 로그인 창에 이유를 보여 준다 */
export const LOGIN_QUERY_KEYS = {
  LOGIN: 'login',
  AUTH_ERROR: 'authError',
} as const;
