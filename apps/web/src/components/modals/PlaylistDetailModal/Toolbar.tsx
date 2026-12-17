import { Trash2 } from 'lucide-react';
import Button from '@/components/ui/Button';

type Props = {
  selectedCount: number;
  onDeleteSelected: () => void;
};

export function Toolbar({ selectedCount, onDeleteSelected }: Props) {
  return (
    <div className="flex items-center justify-between px-6 py-2 bg-accent-pink/10 border-b border-accent-pink/20">
      <span className="text-xs font-bold text-accent-pink">{selectedCount}개 선택됨</span>
      <Button variant="danger" size="sm" onClick={onDeleteSelected}>
        <Trash2 />
        삭제하기
      </Button>
    </div>
  );
}
