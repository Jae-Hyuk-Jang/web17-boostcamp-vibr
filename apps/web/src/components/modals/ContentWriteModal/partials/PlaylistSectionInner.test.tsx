import { fireEvent, render, screen } from '@testing-library/react';
import type { PlaylistBriefResDto } from '@repo/dto';
import type { ListStatus } from '@/hooks';
import { PlaylistRecommendationSection } from './PlaylistSectionInner';

jest.mock('@/components/playlist', () => ({
  PlaylistBriefItem: ({ brief }: { brief: PlaylistBriefResDto }) => <div>{brief.title}</div>,
}));

const brief = { id: 'p1', title: '내 플레이리스트' } as PlaylistBriefResDto;

const renderSection = (props: { status: ListStatus; briefs?: PlaylistBriefResDto[]; errorMessage?: string | null }) => {
  const onRetry = jest.fn().mockResolvedValue(undefined);
  render(
    <PlaylistRecommendationSection
      status={props.status}
      briefs={props.briefs ?? []}
      selectedPlaylistId={null}
      errorMessage={props.errorMessage ?? null}
      onSelect={jest.fn()}
      onRetry={onRetry}
    />,
  );
  return { onRetry };
};

describe('PlaylistRecommendationSection — 글쓰기 모달의 내 플레이리스트 추천', () => {
  it('[#224] 목록을 받지 못했으면 "보관함이 비어있습니다" 대신 오류 문구를 한 번 보여 주고, 다시 시도할 수 있다', () => {
    const { onRetry } = renderSection({ status: 'error', errorMessage: '플레이리스트를 불러오지 못했습니다.' });

    expect(screen.getAllByText('플레이리스트를 불러오지 못했습니다.')).toHaveLength(1);
    expect(screen.queryByText('보관함이 비어있습니다.')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('받은 목록이 비어 있으면 보관함이 비어 있다고 알린다', () => {
    renderSection({ status: 'success' });

    expect(screen.getByText(/보관함이 비어있습니다/)).toBeInTheDocument();
  });

  it('목록은 받았는데 상세를 받지 못했으면 목록을 그대로 두고 아래에 오류 문구를 보여 준다', () => {
    renderSection({ status: 'success', briefs: [brief], errorMessage: '플레이리스트 상세를 불러오지 못했습니다.' });

    expect(screen.getByText('내 플레이리스트')).toBeInTheDocument();
    expect(screen.getByText('플레이리스트 상세를 불러오지 못했습니다.')).toBeInTheDocument();
  });

  it('받는 중에는 불러오는 중이라고 알린다', () => {
    renderSection({ status: 'loading' });

    expect(screen.getByText('불러오는 중...')).toBeInTheDocument();
  });
});
