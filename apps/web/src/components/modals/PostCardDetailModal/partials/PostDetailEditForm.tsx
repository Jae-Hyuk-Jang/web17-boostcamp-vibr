'use client';

import type { UseInlineEditFieldResult } from '@/hooks';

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
        <button
          onClick={() => editing.cancel()}
          className="px-4 py-2 text-sm font-bold text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
        >
          취소
        </button>
        <button
          onClick={() => editing.commit()}
          disabled={editing.isSaving || isNoOpChange}
          className="px-4 py-2 text-sm font-bold text-white bg-accent-cyan rounded-lg hover:bg-cyan-500 transition-colors disabled:opacity-50"
        >
          {editing.isSaving ? '저장 중...' : '저장'}
        </button>
      </div>
    </div>
  );
}
