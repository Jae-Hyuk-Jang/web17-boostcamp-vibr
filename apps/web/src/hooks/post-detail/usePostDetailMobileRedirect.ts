'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useModalStore } from '@/stores';
import useIsMobile from '@/hooks/useIsMobile';

const PROFILE_PATH = /^\/profile\/([^/]+)$/;

/**
 * 프로필 페이지에서 연 게시글 상세가 열린 채로 창이 데스크톱에서 모바일 폭으로 줄면, 모달을 닫고 그 게시글의
 * 게시물 피드(/profile/{id}/posts)로 옮긴다. 처음부터 모바일이었거나 모바일에서 데스크톱으로 넓어질 때는 그대로 둔다.
 */
export function usePostDetailMobileRedirect(postId: string) {
  const router = useRouter();
  const pathname = usePathname();
  const isMobile = useIsMobile();
  const closeModal = useModalStore((s) => s.closeModal);
  // 직전 폭. 마운트 직후(null)에는 비교할 값이 없다
  const prevIsMobileRef = useRef<boolean | null>(null);

  useEffect(() => {
    const isPreviouslyMobile = prevIsMobileRef.current;
    prevIsMobileRef.current = isMobile;
    if (isPreviouslyMobile !== false || !isMobile) return;

    const profileMatch = pathname.match(PROFILE_PATH);
    if (!profileMatch) return;
    closeModal();
    router.push(`/profile/${profileMatch[1]}/posts?postId=${postId}`);
  }, [isMobile, pathname, postId, router, closeModal]);
}
