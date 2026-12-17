import { render, screen } from '@testing-library/react';

import AlbumCover from './AlbumCover';
import { DEFAULT_IMAGES } from '@/constants/defaultImages';

describe('AlbumCover', () => {
  it('표지가 없으면 기본 그림을 보여 주고, 스크린리더는 읽지 않는다', () => {
    render(<AlbumCover src="  " />);

    const img = screen.getByRole('presentation');
    expect(img).toHaveAttribute('alt', '');
    expect(decodeURIComponent(img.getAttribute('src') ?? '')).toContain(DEFAULT_IMAGES.ALBUM);
  });

  it.each([
    ['md', 'size-10', '40'],
    ['lg', 'size-12', '48'],
    ['wide', 'w-21.5', '86'],
  ] as const)('size="%s"는 그 크기로 그리고 그 크기의 이미지를 받는다', (size, className, width) => {
    render(<AlbumCover src="https://is1-ssl.mzstatic.com/a.jpg" size={size} />);

    const img = screen.getByRole('presentation');
    expect(img).toHaveClass(className);
    expect(img).toHaveAttribute('width', width);
  });
});
