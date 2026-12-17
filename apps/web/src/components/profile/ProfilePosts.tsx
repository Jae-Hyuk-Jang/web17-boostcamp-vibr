'use client';

import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { MODAL_TYPES, useModalStore } from '@/stores';
import { PostPreviewDto as PostPreview } from '@repo/dto';
import { Heart, MessageCircle } from 'lucide-react';
import useIsMobile from '@/hooks/useIsMobile';
import StateMessage from '@/ui/StateMessage';

export default function ProfilePosts({ posts, isMyProfile, userId }: { posts: PostPreview[]; isMyProfile: boolean; userId: string }) {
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
      <section className="w-full flex-1 border-t border-primary/20">
        <StateMessage size="lg" title="등록된 글이 없습니다." description={isMyProfile ? '나만의 음악 취향을 공유해보세요.' : undefined} />
      </section>
    );

  return (
    <section className="w-full grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-6 py-8 border-t border-primary/20">
      {posts.map((post, idx) => {
        return (
          // 키보드와 스크린리더로도 열 수 있게 버튼으로 그린다
          <button
            type="button"
            key={`${post.postId}-${idx}`}
            className="group relative block w-full cursor-pointer text-left"
            onClick={() => handleOpenDetail(post.postId)}
            aria-label={`게시글 보기, 좋아요 ${post.likeCount}개, 댓글 ${post.commentCount}개`}
          >
            {post.isMoreThanOneMusic && (
              <>
                <div className="absolute inset-0 bg-gray-3 z-0 transform translate-x-1 translate-y-1 transition-transform duration-200"></div>
                <div className="absolute inset-0 bg-primary/20 z-0 transform translate-x-2 translate-y-2 group-hover:translate-x-3 group-hover:translate-y-3 transition-transform duration-200"></div>
              </>
            )}

            <div
              className={`
                    relative z-10 aspect-square overflow-hidden bg-gray-4
                    group-hover:-translate-y-1 transition-transform duration-200
                    ${post.isMoreThanOneMusic ? 'group-hover:-translate-x-1' : ''} 
                `}
            >
              <Image
                src={post.coverImgUrl}
                alt=""
                fill
                sizes="(min-width: 1536px) 25vw, (min-width: 768px) 33vw, 50vw"
                className="object-cover transition-transform duration-300 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-primary/60 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center text-white space-y-2">
                <div className="flex items-center space-x-2 font-bold 2xl:text-lg">
                  <Heart className="w-6 h-6 fill-current" />
                  <span>{post.likeCount}</span>
                </div>
                <div className="flex items-center space-x-2 font-bold 2xl:text-lg">
                  <MessageCircle className="w-6 h-6 fill-current" />
                  <span>{post.commentCount}</span>
                </div>
              </div>
            </div>
          </button>
        );
      })}
    </section>
  );
}
