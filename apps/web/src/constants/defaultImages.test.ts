import nextConfig from '../../next.config.js';

import { DEFAULT_IMAGES } from './defaultImages';

// next/image는 next.config.js의 remotePatterns에 없는 곳의 이미지를 그리지 못하고 화면을 깨뜨린다
const isAllowedHost = (url: string) => {
  const { hostname } = new URL(url);
  return (nextConfig.images?.remotePatterns ?? []).some((pattern) => {
    if (pattern instanceof URL) return pattern.hostname === hostname;
    const glob = new RegExp(`^${pattern.hostname.replace(/\./g, '\\.').replace(/\*/g, '[^.]*')}$`);
    return glob.test(hostname);
  });
};

describe('DEFAULT_IMAGES', () => {
  it.each(Object.entries(DEFAULT_IMAGES))('%s 이미지 주소는 next/image가 허용한 곳이다', (_name, url) => {
    expect(isAllowedHost(url)).toBe(true);
  });

  // 이미지 최적화(/_next/image)는 SVG를 거부한다. placehold.co는 형식을 적지 않으면 SVG를 준다
  it.each(Object.entries(DEFAULT_IMAGES).filter(([, url]) => new URL(url).hostname === 'placehold.co'))(
    '%s 자리 표시 이미지는 SVG가 아닌 형식을 적는다',
    (_name, url) => {
      expect(new URL(url).pathname).toMatch(/\/(png|jpe?g|webp|gif|avif)$/);
    },
  );
});
