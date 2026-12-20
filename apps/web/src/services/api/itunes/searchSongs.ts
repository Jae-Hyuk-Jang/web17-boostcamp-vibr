import { ITUNES_SEARCH } from '@/constants';
import { toErrorMessage } from '@/utils';

export interface ItunesSongResult {
  // iTunes 기본 필드
  trackId: number;
  trackName: string;
  artistName: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackTimeMillis?: number;

  // 기타 응답 필드
  kind?: string;
  wrapperType?: string;
  collectionName?: string;
}

type SearchItunesSongsParams = {
  keyword: string;
  signal?: AbortSignal;
};

const ITUNES_SEARCH_ENDPOINT = 'https://itunes.apple.com/search';

/**
 * iTunes 곡 검색. 키가 없어 브라우저에서 바로 부른다(Apple이 다른 출처의 요청을 허용한다).
 * YouTube처럼 서버를 거치게 하지 않는다. 그러면 모든 사용자의 검색이 서버 한 곳에서 나가, Apple의 호출 한도(분당 약 20회)에 금방 닿는다
 */
export const searchItunesSongs = async ({ keyword, signal }: SearchItunesSongsParams): Promise<ItunesSongResult[]> => {
  const trimmed = keyword.trim();
  if (!trimmed) return [];

  const params = new URLSearchParams({ term: trimmed, entity: 'song', limit: String(ITUNES_SEARCH.DEFAULT_LIMIT), country: ITUNES_SEARCH.COUNTRY });
  const res = await fetch(`${ITUNES_SEARCH_ENDPOINT}?${params.toString()}`, { method: 'GET', signal });

  if (!res.ok) {
    throw new Error(toErrorMessage(res.status));
  }

  const data = await res.json();
  return Array.isArray(data.results) ? data.results : [];
};
