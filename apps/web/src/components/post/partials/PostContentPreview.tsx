'use client';

import Button from '@/components/ui/Button';

type Props = {
  content: string;
  onClickMore?: () => void;
};

export default function PostContentPreview({ content, onClickMore }: Props) {
  const handleMore = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onClickMore?.();
  };

  return (
    <div className="text-primary">
      <p className="text-sm sm:text-base font-medium leading-relaxed line-clamp-3">{content}</p>
      <Button variant="link" size="sm" className="mt-2" onClick={handleMore}>
        더보기...
      </Button>
    </div>
  );
}
