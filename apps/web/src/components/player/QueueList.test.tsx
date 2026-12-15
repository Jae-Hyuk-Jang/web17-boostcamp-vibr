import { fireEvent, render, screen, within } from '@testing-library/react';
import type { MusicResponseDto as Music } from '@repo/dto';
import { MusicProvider } from '@repo/dto/values';

import { usePlayerStore } from '@/stores';

import QueueList from './QueueList';

jest.mock('@/hooks/auth/client', () => ({ useAuthMe: () => ({ isAuthenticated: false }) }));
jest.mock('@/hooks', () => ({ useMusicActions: () => ({ openWriteModalWithQueue: jest.fn(), addQueueToArchive: jest.fn() }) }));

const music = (id: string): Music => ({
  id,
  provider: MusicProvider.ITUNES,
  trackUri: `https://audio.example/${id}.m4a`,
  albumCoverUrl: `https://is1-ssl.mzstatic.com/${id}.jpg`,
  title: `곡 ${id}`,
  artistName: '가수',
  durationMs: 1000,
});

const row = (title: string) => screen.getByText(title).closest('li') as HTMLElement;

describe('QueueList — 곡 행의 위·아래·삭제', () => {
  const moveUp = jest.fn();
  const moveDown = jest.fn();
  const removeFromQueue = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    usePlayerStore.setState({ queue: [music('a'), music('b')], currentMusic: null, moveUp, moveDown, removeFromQueue });
    render(<QueueList />);
  });

  it('첫 곡은 위로가, 마지막 곡은 아래로가 꺼진다', () => {
    expect(within(row('곡 a')).getByRole('button', { name: '위로' })).toBeDisabled();
    expect(within(row('곡 a')).getByRole('button', { name: '아래로' })).toBeEnabled();
    expect(within(row('곡 b')).getByRole('button', { name: '아래로' })).toBeDisabled();
  });

  it('위로·아래로는 그 행의 순번으로, 삭제는 그 곡의 id로 큐를 고친다', () => {
    fireEvent.click(within(row('곡 b')).getByRole('button', { name: '위로' }));
    fireEvent.click(within(row('곡 a')).getByRole('button', { name: '아래로' }));
    fireEvent.click(within(row('곡 b')).getByRole('button', { name: '삭제' }));

    expect(moveUp).toHaveBeenCalledWith(1);
    expect(moveDown).toHaveBeenCalledWith(0);
    expect(removeFromQueue).toHaveBeenCalledWith('b');
  });
});
