import { toast } from 'react-toastify';

/** 게시글 주소를 클립보드에 복사하고 결과를 알린다(게시글 카드와 상세의 공유 버튼) */
export const copyPostLink = async (postId: string) => {
  try {
    await navigator.clipboard.writeText(`${window.location.origin}/post/${postId}`);
    toast.success('링크가 복사되었습니다!');
  } catch {
    // 보안 연결(https)이 아니거나 브라우저가 클립보드 접근을 막았다
    toast.error('링크 복사에 실패했습니다.');
  }
};
