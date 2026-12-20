import styles from './page.module.css';

export default function OfflinePage() {
  return (
    <main className={styles.offline}>
      <div className={styles.card}>
        <p className={styles.label}>Offline</p>
        <h1 className={styles.title}>Connection lost</h1>
        <p className={styles.description}>
          VIBR could not reach the network. Reconnect and refresh to continue browsing feeds, playlists, and music.
        </p>
      </div>
    </main>
  );
}
