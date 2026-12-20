import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import styles from './page.module.css';

export default function Setting() {
  return (
    <div className={styles.setting}>
      <section className={styles.row}>
        <h2 className={styles.title}>이용 약관</h2>
        <ChevronRight />
        <Link href="/setting/terms" className={styles.link}>
          이용 약관 확인 및 철회
        </Link>
      </section>
    </div>
  );
}
