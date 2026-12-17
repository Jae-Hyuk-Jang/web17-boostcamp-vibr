import { Sparkles } from 'lucide-react';
import type { PlaylistBriefResDto } from '@repo/dto';

import { PlaylistBriefItem } from '@/components/playlist';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import StateMessage from '@/components/ui/StateMessage';
import type { ListStatus } from '@/hooks';

interface PlaylistRecommendationSectionProps {
  status: ListStatus;
  briefs: PlaylistBriefResDto[];
  selectedPlaylistId: string | null;
  errorMessage: string | null;
  onSelect: (playlistId: string) => void;
  onRetry: () => void;
}

export function PlaylistRecommendationSection({
  status,
  briefs,
  selectedPlaylistId,
  errorMessage,
  onSelect,
  onRetry,
}: Readonly<PlaylistRecommendationSectionProps>) {
  const renderBody = () => {
    if (status === 'loading') return <LoadingSpinner hStyle="py-4" label="불러오는 중..." />;
    // 받지 못한 것을 "보관함이 비어있습니다"로 보여 주지 않는다
    if (status === 'error') return <StateMessage size="sm" title={errorMessage ?? '플레이리스트를 불러오지 못했습니다.'} onRetry={onRetry} />;
    if (briefs.length === 0) return <StateMessage size="sm" title="보관함이 비어있습니다." onRetry={onRetry} />;

    return (
      <div className="space-y-1">
        {briefs.map((pl) => (
          <PlaylistBriefItem key={pl.id} brief={pl} onSelect={onSelect} busyLabel={selectedPlaylistId === pl.id ? '불러오는 중' : undefined} />
        ))}
      </div>
    );
  };

  return (
    <>
      <div className="px-4 py-2 flex items-center text-xs font-bold text-accent-cyan uppercase tracking-wider bg-gray-4/50 border-b border-gray-3 mb-1">
        <Sparkles className="w-3 h-3 mr-1" />
        추천 (내 플레이리스트)
      </div>
      {renderBody()}
      {errorMessage && status !== 'error' ? <div className="px-4 py-2 text-[11px] text-gray-1">{errorMessage}</div> : null}
    </>
  );
}
