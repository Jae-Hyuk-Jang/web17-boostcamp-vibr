import { useCreatePlaylist } from '@/queries/playlist';
import { Plus } from 'lucide-react';
import Button from '@/components/ui/Button';

export default function ArchiveViewHeader() {
  const createPlaylist = useCreatePlaylist();

  // 실패 알림은 공용 오류 처리가 띄운다
  const handleCreatePlaylist = () => {
    createPlaylist.mutate();
  };

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
      <div>
        <h1 className="text-3xl font-black text-primary italic uppercase tracking-tighter">My Archive</h1>
        <p className="text-gray-500 font-medium mt-1">나만의 플레이리스트를 관리하세요</p>
      </div>

      <Button className="mt-4 md:mt-0" onClick={handleCreatePlaylist} isLoading={createPlaylist.isPending}>
        <Plus />
        플레이리스트 추가
      </Button>
    </div>
  );
}
