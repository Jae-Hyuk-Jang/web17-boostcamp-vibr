// next/image로 그리므로 next.config.js의 remotePatterns에 있는 곳이어야 하고, SVG가 아니어야 한다(이미지 최적화가 SVG를 거부해 깨진다).
// placehold.co는 형식을 적지 않으면 SVG를 주므로 /png를 붙인다
export const DEFAULT_IMAGES = {
  PROFILE: 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y&s=128',
  ALBUM: 'https://placehold.co/400x400/png?text=Music+Album',
  POST: 'https://placehold.co/600x400/png?text=Post+Here!',
} as const;
