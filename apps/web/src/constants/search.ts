export const ITUNES_SEARCH = {
  DEBOUNCE_MS: 300,
  MIN_QUERY_LENGTH: 2,
  DEFAULT_LIMIT: 20,
  COUNTRY: 'KR' as const,
} as const;

export const YOUTUBE_SEARCH = {
  DEBOUNCE_MS: 500,
  MIN_QUERY_LENGTH: 2,
  DEFAULT_LIMIT: 30,
  COUNTRY: 'KR' as const,
} as const;

/** 닉네임 검색. 곡 검색과 따로 정한다(곡 검색 설정을 바꿔도 사용자 검색이 함께 바뀌지 않게) */
export const USER_SEARCH = {
  DEBOUNCE_MS: 300,
  MIN_QUERY_LENGTH: 2,
} as const;
