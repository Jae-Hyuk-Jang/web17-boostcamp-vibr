'use client';

import type { UseInlineEditFieldResult } from '@/hooks';
import Button from '@/components/ui/Button';

type Props = {
  editing: UseInlineEditFieldResult<string>;
  /** 편집을 시작한 본문. 바뀐 것이 없으면 저장하지 않는다 */
  originalContent: string;
};

export default function PostDetailEditForm({ editing, originalContent }: Props) {
  const value = editing.draft ?? '';
  const isNoOpChange = editing.draft === originalContent;

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <textarea
        className="w-full p-3 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-accent-cyan transition-all"
        value={value}
        onChange={(e) => editing.setDraft(e.target.value)}
        rows={10}
      />
      <div className="flex justify-end gap-2 mt-4">
        <Button variant="secondary" size="sm" onClick={() => editing.cancel()}>
          취소
        </Button>
        <Button size="sm" onClick={() => editing.commit()} disabled={isNoOpChange} isLoading={editing.isSaving}>
          저장
        </Button>
      </div>
    </div>
  );
}
