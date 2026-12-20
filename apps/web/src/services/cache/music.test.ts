import { act, renderHook } from '@testing-library/react';
import type { MusicResponseDto as Music } from '@repo/dto';
import { MusicProvider } from '@repo/dto/values';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';
import { useRegisterMusics } from './music';

jest.mock('@/services/api/internal/music', () => ({
  createMusics: jest.fn(),
}));

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

const { createMusics } = jest.requireMock('@/services/api/internal/music') as { createMusics: jest.Mock };
const { toast } = jest.requireMock('react-toastify') as { toast: { error: jest.Mock } };

const DB_ID_A = '019be163-4b37-76ad-aeb3-6986a3489de6';
const DB_ID_B = '019be163-4b3a-7619-a3cd-75302c5451e6';

const music = (id: string, title = id): Music => ({
  id,
  title,
  artistName: '가수',
  albumCoverUrl: 'cover',
  trackUri: `uri-${id}`,
  provider: MusicProvider.ITUNES,
  durationMs: 1000,
});

const renderRegister = () => renderHook(() => useRegisterMusics(), { wrapper: createQueryClientWrapper(createTestQueryClient()) });

describe('곡 등록 — 외부 검색 결과의 곡을 DB id를 가진 곡으로 바꾼다', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('외부 id의 곡은 서버에 등록하고, 서버가 돌려준 곡(DB id)을 준다', async () => {
    createMusics.mockResolvedValue([music(DB_ID_A, '곡')]);
    const { result } = renderRegister();

    let registered: Music[] = [];
    await act(async () => {
      registered = await result.current.mutateAsync([music('1440857781', '곡')]);
    });

    expect(createMusics).toHaveBeenCalledTimes(1);
    // 서버에는 곡 정보만 보낸다(외부 id는 보내지 않는다)
    expect(createMusics).toHaveBeenCalledWith({
      musics: [
        {
          trackUri: 'uri-1440857781',
          provider: MusicProvider.ITUNES,
          albumCoverUrl: 'cover',
          title: '곡',
          artistName: '가수',
          durationMs: 1000,
        },
      ],
    });
    expect(registered).toEqual([music(DB_ID_A, '곡')]);
  });

  it('이미 등록된 곡(DB id)은 요청하지 않고 그대로 준다', async () => {
    const { result } = renderRegister();

    let registered: Music[] = [];
    await act(async () => {
      registered = await result.current.mutateAsync([music(DB_ID_A), music(DB_ID_B)]);
    });

    expect(createMusics).not.toHaveBeenCalled();
    expect(registered).toEqual([music(DB_ID_A), music(DB_ID_B)]);
  });

  it('등록된 곡과 아닌 곡이 섞여 있으면 아닌 곡만 등록하고, 순서는 받은 그대로다', async () => {
    createMusics.mockImplementation(async ({ musics }: { musics: { title: string }[] }) => musics.map((dto) => music(DB_ID_B, dto.title)));
    const { result } = renderRegister();

    let registered: Music[] = [];
    await act(async () => {
      registered = await result.current.mutateAsync([music('external-1', '새 곡'), music(DB_ID_A, '있던 곡')]);
    });

    expect(createMusics).toHaveBeenCalledTimes(1);
    expect(createMusics.mock.calls[0]?.[0].musics.map((m: Music) => m.title)).toEqual(['새 곡']);
    expect(registered.map((m) => [m.id, m.title])).toEqual([
      [DB_ID_B, '새 곡'],
      [DB_ID_A, '있던 곡'],
    ]);
  });

  it('등록되지 않은 곡이 여럿이면 한 번의 요청으로 보내고, 서버가 준 곡을 받은 순서대로 넣는다', async () => {
    createMusics.mockResolvedValue([music(DB_ID_A, '첫 곡'), music(DB_ID_B, '둘째 곡')]);
    const { result } = renderRegister();

    let registered: Music[] = [];
    await act(async () => {
      registered = await result.current.mutateAsync([music('external-1', '첫 곡'), music('external-2', '둘째 곡')]);
    });

    expect(createMusics).toHaveBeenCalledTimes(1);
    expect(registered.map((m) => m.id)).toEqual([DB_ID_A, DB_ID_B]);
  });

  it('여러 곡을 등록하다 실패해도 한 번만 알린다', async () => {
    createMusics.mockRejectedValue(new Error('fail'));
    const { result } = renderRegister();

    await act(async () => {
      await result.current.mutateAsync([music('external-1'), music('external-2'), music('external-3')]).catch(() => undefined);
    });

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith('곡을 준비하지 못했습니다. 다시 시도해주세요.');
  });
});
