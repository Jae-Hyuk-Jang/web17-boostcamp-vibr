'use client';

import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { MODAL_TYPES, useModalStore } from '@/stores';
import type { PostResponseDto as Post } from '@repo/dto';
import { Heart, MessageCircle } from 'lucide-react';
import useIsMobile from '@/hooks/useIsMobile';
import StateMessage from '@/ui/StateMessage';
import { usePostCacheSync } from '@/services/cache/post';
import styles from './ProfilePosts.module.css';

export default function ProfilePosts({ posts, isMyProfile, userId }: { posts: Post[]; isMyProfile: boolean; userId: string }) {
  const router = useRouter();
  const openModal = useModalStore((s) => s.openModal);
  const isMobile = useIsMobile();

  const handleOpenDetail = (postId: string) => {
    if (isMobile) {
      router.push(`/profile/${userId}/posts?postId=${postId}`);
    } else {
      openModal(MODAL_TYPES.POST_DETAIL, { postId });
    }
  };

  if (posts.length === 0)
    return (
      <section className={styles.empty}>
        <StateMessage size="lg" title="등록된 글이 없습니다." description={isMyProfile ? '나만의 음악 취향을 공유해보세요.' : undefined} />
      </section>
    );

  return (
    <section className={styles.grid}>
      {posts.map((post, idx) => (
        <PostTile key={`${post.id}-${idx}`} post={post} onOpen={handleOpenDetail} />
      ))}
    </section>
  );
}

/** 격자 한 칸. 좋아요·댓글 수는 게시글 상세 캐시에서 읽어, 다른 화면에서 바꾼 값이 다시 받지 않아도 보인다 */
function PostTile({ post: listedPost, onOpen }: { post: Post; onOpen: (postId: string) => void }) {
  const { data: post } = usePostCacheSync(listedPost.id, listedPost);
  const isMoreThanOneMusic = post.musics.length > 1;

  return (
    // 키보드와 스크린리더로도 열 수 있게 버튼으로 그린다
    <button
      type="button"
      className={styles.tile}
      data-stacked={isMoreThanOneMusic}
      onClick={() => onOpen(post.id)}
      aria-label={`게시글 보기, 좋아요 ${post.likeCount}개, 댓글 ${post.commentCount}개`}
    >
      {isMoreThanOneMusic && (
        <>
          <div className={styles.stackBack} />
          <div className={styles.stackFront} />
        </>
      )}

      <div className={styles.cover}>
        <Image src={post.coverImgUrl} alt="" fill sizes="(min-width: 1536px) 25vw, (min-width: 768px) 33vw, 50vw" className={styles.coverImage} />
        <div className={styles.counts}>
          <div className={styles.count}>
            <Heart className={styles.countIcon} />
            <span>{post.likeCount}</span>
          </div>
          <div className={styles.count}>
            <MessageCircle className={styles.countIcon} />
            <span>{post.commentCount}</span>
          </div>
        </div>
      </div>
    </button>
  );
}
