import { toast } from 'react-toastify';

import { copyPostLink } from './postLink';

jest.mock('react-toastify', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const writeText = jest.fn();

describe('copyPostLink', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(navigator, { clipboard: { writeText } });
  });

  it('게시글 주소를 복사하고 알린다', async () => {
    writeText.mockResolvedValue(undefined);

    await copyPostLink('post-1');

    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/post/post-1`);
    expect(toast.success).toHaveBeenCalledWith('링크가 복사되었습니다!');
  });

  it('복사하지 못하면 실패를 알린다', async () => {
    writeText.mockRejectedValue(new Error('denied'));

    await copyPostLink('post-1');

    expect(toast.error).toHaveBeenCalledWith('링크 복사에 실패했습니다.');
    expect(toast.success).not.toHaveBeenCalled();
  });
});
