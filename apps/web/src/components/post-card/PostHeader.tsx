'use client';

import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { formatRelativeTime } from '@/utils';
import type { PostResponseDto } from '@repo/dto';
import { useDeletePost } from '@/services/cache/post';
import Avatar from '@/ui/Avatar';
import ConfirmOverlay from '@/ui/ConfirmOverlay';
import Menu, { type MenuItem } from '@/ui/Menu';
import { toast } from 'react-toastify';
import styles from './PostHeader.module.css';

type Props = {
  post: PostResponseDto;
  isOwner: boolean;
  onUserClick: (userId: string) => void;
  onEditPost?: () => void;
  /** 메뉴에 삭제를 둘지. 게시글 상세 모달에서는 끈다(모달 위에 확인창을 또 띄우지 않는다. 삭제는 카드 메뉴에서) */
  isDeletable?: boolean;
};

export default function PostHeader({ post, isOwner, onUserClick, onEditPost, isDeletable = true }: Props) {
  const createdAtText = formatRelativeTime(post.createdAt);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const deletePostMutation = useDeletePost();

  const menuItems: MenuItem[] = [{ label: '수정하기', icon: Pencil, onSelect: () => onEditPost?.() }];
  if (isDeletable) menuItems.push({ label: '삭제하기', icon: Trash2, onSelect: () => setIsConfirmOpen(true), isDanger: true });

  const handleConfirmDelete = async () => {
    setIsConfirmOpen(false);
    try {
      // 피드·프로필·보관함 갱신은 useDeletePost가 맡는다. 목록이 갱신되며 이 카드가 먼저 사라질 수 있어,
      // mutate의 콜백 대신 결과를 기다린 뒤 알린다(콜백은 컴포넌트가 사라지면 불리지 않는다)
      await deletePostMutation.mutateAsync({ postId: post.id, playlistId: post.playlist.id });
    } catch {
      return; // 실패 알림은 공용 오류 처리가 띄운다
    }
    toast.success('삭제했습니다.');
  };

  return (
    <div className={styles.header}>
      <button
        type="button"
        className={styles.author}
        onClick={(e) => {
          e.stopPropagation();
          onUserClick(post.author.id);
        }}
      >
        <Avatar src={post.author.profileImgUrl} alt="" className={styles.avatar} />
        <span className={styles.authorText}>
          <span className={styles.name}>{post.author.nickname}</span>
          <span className={styles.time}>{createdAtText}</span>
        </span>
      </button>

      {isOwner && <Menu label="더보기" items={menuItems} />}

      <ConfirmOverlay
        open={isConfirmOpen}
        title="게시글을 삭제할까요?"
        description="삭제한 게시글은 되돌릴 수 없습니다."
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </div>
  );
}
