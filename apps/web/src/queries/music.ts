'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import type { CreateMusicReqDto, MusicResponseDto as Music } from '@repo/dto';
import { createMusics } from '@/api/internal/music';
import { searchItunesSongs } from '@/api/itunes/searchSongs';
import { searchYoutubeVideos } from '@/api/youtube/searchVideos';
import { ITUNES_SEARCH } from '@/constants';
import { itunesSongToMusic, youtubeVideoToMusic } from '@/mappers';
import { musicKeys } from '@/queryKeys';

/** 서버에 등록된 곡은 id가 DB의 UUID다. 외부 검색(iTunes·YouTube) 결과는 id가 그 서비스의 것이다 */
const isRegistered = (music: Music): boolean =>
  Boolean(music.id) && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(music.id);

const toCreateMusicReqDto = (music: Music): CreateMusicReqDto => ({
  trackUri: music.trackUri,
  provider: music.provider,
  albumCoverUrl: music.albumCoverUrl,
  title: music.title,
  artistName: music.artistName,
  durationMs: music.durationMs,
});

/**
 * 곡을 서버에 등록해 DB id를 가진 곡으로 바꾼다. 재생 큐·글쓰기·보관함은 DB id로 곡을 다루므로,
 * 외부 검색 결과를 쓰기 전에 거친다. 등록되지 않은 곡만 한 번의 요청으로 보내고(서버가 받은 순서대로 돌려준다),
 * 모두 등록된 곡이면 요청하지 않는다. 순서는 받은 그대로다.
 * 곡 등록은 다른 화면이 보는 캐시를 바꾸지 않아 갱신할 것이 없다.
 */
export const useRegisterMusics = () =>
  useMutation({
    mutationFn: async (musics: Music[]): Promise<Music[]> => {
      const unregistered = musics.filter((music) => !isRegistered(music));
      if (unregistered.length === 0) return musics;
      const registered = await createMusics({ musics: unregistered.map(toCreateMusicReqDto) });
      const registeredOf = new Map(unregistered.map((music, index) => [music, registered[index] ?? music]));
      return musics.map((music) => registeredOf.get(music) ?? music);
    },
    meta: { errorMessage: '곡을 준비하지 못했습니다. 다시 시도해주세요.' },
  });

/*
 * 외부 음악 검색. 같은 검색어의 결과는 한 번 받으면 다시 받지 않는다(staleTime: Infinity).
 * 실패하면 다시 보내지 않고 바로 알린다. 실패한 검색어는 다른 검색어로 바뀐 뒤 다시 입력하면 그때 다시 받는다.
 * 검색어가 바뀌면 받던 요청은 쿼리가 signal로 끊는다.
 */

/** iTunes 곡 검색. 미리듣기 주소가 없는 곡은 재생할 수 없어 뺀다 */
export const useItunesSearchQuery = ({ query, enabled }: { query: string; enabled: boolean }) =>
  useQuery({
    queryKey: musicKeys.itunesSearch(query),
    queryFn: async ({ signal }) => {
      const { results } = await searchItunesSongs({ keyword: query, limit: ITUNES_SEARCH.DEFAULT_LIMIT, country: ITUNES_SEARCH.COUNTRY, signal });
      return results.map(itunesSongToMusic).filter((music) => music.trackUri.trim().length > 0);
    },
    enabled,
    staleTime: Infinity,
    retry: false,
  });

/**
 * YouTube 영상 검색. 검색 한 번이 하루 할당량을 크게 쓰므로, 받은 결과는 페이지를 새로 열 때까지 남긴다(gcTime: Infinity).
 * 모바일 검색 시트나 글쓰기를 닫았다 열어도, 검색 드로어에서 찾은 검색어를 곡 고르기에서 다시 입력해도 다시 받지 않는다.
 */
export const useYoutubeSearchQuery = ({ query, enabled }: { query: string; enabled: boolean }) =>
  useQuery({
    queryKey: musicKeys.youtubeSearch(query),
    queryFn: async ({ signal }) => (await searchYoutubeVideos({ keyword: query, signal })).map(youtubeVideoToMusic),
    enabled,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });
