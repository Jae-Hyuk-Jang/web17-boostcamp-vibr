'use client';

import PlaylistItem from './PlaylistItem';
import ArchiveViewHeader from './ArchiveViewHeader';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import LoginRequestScreen from '@/components/ui/LoginRequestScreen';
import { useAuthMe } from '@/hooks/auth/client';
import { usePlaylists } from '@/queries/playlist';
import Button from '@/components/ui/Button';

export default function ArchiveView() {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuthMe();
  // 내 플레이리스트라 로그인한 것을 확인한 뒤에 받는다
  const { data: playlists, isPending, isError, refetch } = usePlaylists(isAuthenticated);

  if (!isAuthLoading && !isAuthenticated) return <LoginRequestScreen />;

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <ArchiveViewHeader />

      {/* 받지 못하면 알리고 다시 시도하게 한다. 이미 받은 목록이 있으면 그대로 둔다 */}
      {isError && (
        <div className="py-6 text-center">
          <p className="font-bold text-primary">플레이리스트를 불러오지 못했습니다.</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => void refetch()}>
            다시 시도
          </Button>
        </div>
      )}

      {isPending && <LoadingSpinner hStyle="py-16" label="플레이리스트를 불러오는 중..." />}

      {playlists?.length === 0 && (
        <div className="py-16 text-center">
          <p className="font-bold text-primary">아직 플레이리스트가 없어요.</p>
          <p className="mt-2 text-sm text-gray-500">플레이리스트 추가 버튼으로 첫 플레이리스트를 만들어 보세요.</p>
        </div>
      )}

      {playlists && playlists.length > 0 && (
        <div className="w-full flex flex-col space-y-4">
          {playlists.map((playlist) => (
            <PlaylistItem key={playlist.id} playlist={playlist} />
          ))}
        </div>
      )}
    </div>
  );
}
