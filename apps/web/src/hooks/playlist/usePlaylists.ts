'use client';

import { useQuery } from '@tanstack/react-query';

import { getAllPlaylists } from '@/api/internal';
import { playlistKeys } from '@/queryKeys';

export const usePlaylists = (enabled: boolean = true) =>
  useQuery({
    queryKey: playlistKeys.mine(),
    queryFn: getAllPlaylists,
    enabled,
  });
