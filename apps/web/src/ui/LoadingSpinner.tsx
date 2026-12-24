import styles from './LoadingSpinner.module.css';

type Props = {
  /** 높이나 위아래 여백을 정하는 클래스. 주지 않으면 감싼 영역을 채우고 적어도 200px을 차지한다 */
  hStyle?: string;
  /** 무엇을 불러오는지 알리는 문구. 주면 스피너 아래에 보여 주고, 스크린리더도 읽도록 상태(status)로 알린다 */
  label?: string;
};

export default function LoadingSpinner({ hStyle, label }: Props) {
  return (
    <div role={label ? 'status' : undefined} className={`${styles.area} ${hStyle ?? styles.fill}`}>
      <div className={styles.spinner} />
      {label && <p className={styles.label}>{label}</p>}
    </div>
  );
}
