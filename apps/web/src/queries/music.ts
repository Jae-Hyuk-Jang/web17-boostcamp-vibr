'use client';

import { useMutation } from '@tanstack/react-query';
import type { CreateMusicReqDto, MusicResponseDto as Music } from '@repo/dto';
import { createMusic } from '@/api/internal/music';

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
 * 외부 검색 결과를 쓰기 전에 거친다. 이미 등록된 곡은 요청 없이 그대로 돌려주고, 순서는 받은 그대로다.
 * 여러 곡을 한 번의 변경으로 다뤄 실패 알림이 곡 수만큼 뜨지 않는다.
 * 곡 등록은 다른 화면이 보는 캐시를 바꾸지 않아 갱신할 것이 없다.
 */
export const useRegisterMusics = () =>
  useMutation({
    mutationFn: (musics: Music[]): Promise<Music[]> =>
      Promise.all(musics.map((music) => (isRegistered(music) ? music : createMusic(toCreateMusicReqDto(music))))),
    meta: { errorMessage: '곡을 준비하지 못했습니다. 다시 시도해주세요.' },
  });
