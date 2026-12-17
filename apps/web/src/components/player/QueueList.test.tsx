import { fireEvent, render, screen, within } from '@testing-library/react';
import type { MusicResponseDto as Music } from '@repo/dto';
import { MusicProvider } from '@repo/dto/values';

import { usePlayerStore } from '@/stores';

import QueueList from './QueueList';

jest.mock('@/hooks/useAuthMe', () => ({ useAuthMe: () => ({ isAuthenticated: false }) }));
jest.mock('@/hooks/useMusicActions', () => ({ __esModule: true, default: () => ({ openWriteModal: jest.fn(), addToArchive: jest.fn() }) }));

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

const titles = () => usePlayerStore.getState().queue.map((m) => m.title);
const dataTransfer = { setData: jest.fn(), effectAllowed: '', dropEffect: '' };

describe('QueueList', () => {
  beforeEach(() => {
    usePlayerStore.setState({ queue: [music('a'), music('b'), music('c')], currentMusic: null });
    render(<QueueList />);
  });

  it('첫 곡은 위로가, 마지막 곡은 아래로가 꺼진다', () => {
    expect(within(row('곡 a')).getByRole('button', { name: '위로' })).toBeDisabled();
    expect(within(row('곡 a')).getByRole('button', { name: '아래로' })).toBeEnabled();
    expect(within(row('곡 c')).getByRole('button', { name: '아래로' })).toBeDisabled();
  });

  it('위로·아래로는 한 칸 옮기고, 삭제는 그 곡만 뺀다', () => {
    fireEvent.click(within(row('곡 b')).getByRole('button', { name: '위로' }));
    expect(titles()).toEqual(['곡 b', '곡 a', '곡 c']);

    fireEvent.click(within(row('곡 a')).getByRole('button', { name: '아래로' }));
    expect(titles()).toEqual(['곡 b', '곡 c', '곡 a']);

    fireEvent.click(within(row('곡 c')).getByRole('button', { name: '삭제' }));
    expect(titles()).toEqual(['곡 b', '곡 a']);
  });

  it('행을 끌어 다른 행에 놓으면 그 자리로 옮긴다', () => {
    fireEvent.dragStart(row('곡 a'), { dataTransfer });
    fireEvent.dragOver(row('곡 c'), { dataTransfer });
    fireEvent.drop(row('곡 c'), { dataTransfer });

    expect(titles()).toEqual(['곡 b', '곡 c', '곡 a']);
  });

  it('이 목록에서 끌기 시작하지 않은 것(파일, 링크)을 놓으면 순서를 바꾸지 않는다', () => {
    fireEvent.dragOver(row('곡 c'), { dataTransfer });
    fireEvent.drop(row('곡 c'), { dataTransfer: { ...dataTransfer, getData: () => '' } });

    expect(titles()).toEqual(['곡 a', '곡 b', '곡 c']);
  });
});
