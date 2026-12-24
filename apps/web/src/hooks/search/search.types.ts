export type SearchMode = 'music' | 'user' | 'video';
export type ContentSearchMode = Exclude<SearchMode, 'user'>;

export type SearchStatus = 'idle' | 'loading' | 'success' | 'empty' | 'error';

/** 검색 훅(곡, 영상, 사용자)이 받는 값. 기다리는 시간과 최소 글자 수를 주지 않으면 검색마다 정한 값을 쓴다 */
export type SearchOptions = {
  query: string;
  enabled?: boolean;
  debounceMs?: number;
  minQueryLength?: number;
};
