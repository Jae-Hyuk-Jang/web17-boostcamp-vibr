'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { MoreHorizontal } from 'lucide-react';
import { coalesceImageSrc, formatRelativeTime } from '@/utils';
import type { PostResponseDto } from '@repo/dto';
import { DEFAULT_IMAGES } from '@/constants';
import { useDeletePost } from '@/queries/post';
import ConfirmOverlay from '@/components/ui/ConfirmOverlay';
import { toast } from 'react-toastify';
import Button from '@/components/ui/Button';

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
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const deletePostMutation = useDeletePost();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node) && buttonRef.current && !buttonRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    if (isMenuOpen) {
      document.addEventListener('click', handleClickOutside);
    }

    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [isMenuOpen]);

  const handleUser = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    onUserClick(post.author.id);
  };

  const handleMoreMenuToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setIsMenuOpen((prev) => !prev);
  };

  const handleEditPost = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onEditPost?.();
    setIsMenuOpen(false);
  };

  const handleDeletePost = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setIsMenuOpen(false);
    setIsConfirmOpen(true);
  };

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

  const profileImg = coalesceImageSrc(post.author.profileImgUrl, DEFAULT_IMAGES.PROFILE);

  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-3 cursor-pointer group min-w-0" onClick={handleUser}>
        <div className="relative w-10 h-10 rounded-full border-2 border-primary overflow-hidden bg-gray-100 shrink-0 group-hover:ring-2 ring-accent-cyan transition-all">
          <Image src={profileImg} alt={post.author.nickname} fill sizes="40px" className="object-cover" />
        </div>

        <div className="min-w-0">
          <h3 className="font-bold lg:text-lg leading-none truncate group-hover:text-accent-pink transition-colors">{post.author.nickname}</h3>
          <span className="text-xs text-gray-500 font-medium">{createdAtText}</span>
        </div>
      </div>

      {isOwner && (
        <div className="relative">
          <Button
            ref={buttonRef}
            variant="ghost"
            size="icon"
            onClick={handleMoreMenuToggle}
            aria-label="더보기"
            aria-expanded={isMenuOpen}
            title="더보기"
          >
            <MoreHorizontal />
          </Button>
          {isMenuOpen && (
            <div
              ref={menuRef}
              className="absolute top-full right-0 mt-2 bg-white border border-primary rounded-lg overflow-hidden min-w-24 z-30 animate-in fade-in zoom-in duration-200"
            >
              <button
                onClick={handleEditPost}
                className="block w-full px-4 py-2.5 text-sm text-blue-500 font-bold hover:bg-blue-50 transition-colors text-left"
              >
                수정하기
              </button>
              {isDeletable && (
                <button
                  onClick={handleDeletePost}
                  className="block w-full px-4 py-2.5 text-sm text-red-500 font-bold border-t border-gray-3 hover:bg-red-50 transition-colors text-left"
                >
                  삭제하기
                </button>
              )}
            </div>
          )}
        </div>
      )}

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
