import Link from 'next/link';
import StateMessage from '@/ui/StateMessage';
import styles from './not-found.module.css';

/** 없는 주소와 notFound()(지워진 게시글 등)에서 보여 준다. 없으면 Next.js의 영어 기본 화면이 나온다 */
export default function NotFound() {
  return (
    <div className={styles.notFound}>
      <StateMessage size="lg" title="페이지를 찾을 수 없습니다." description="주소가 바뀌었거나 지워진 게시글일 수 있어요." />
      <Link href="/" className={styles.home}>
        홈으로 가기
      </Link>
    </div>
  );
}
