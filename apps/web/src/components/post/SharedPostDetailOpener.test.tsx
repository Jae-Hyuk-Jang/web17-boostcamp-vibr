import { render } from '@testing-library/react';
import SharedPostDetailOpener from './SharedPostDetailOpener';
import { MODAL_TYPES, useModalStore } from '@/stores';

describe('SharedPostDetailOpener', () => {
  beforeEach(() => {
    useModalStore.setState({ isOpen: false, modalType: null, modalProps: {} });
  });

  it('공유 링크로 받은 글의 상세 모달을 id만 넘겨 연다', () => {
    const { container } = render(<SharedPostDetailOpener postId="shared-post" />);

    expect(useModalStore.getState().modalType).toBe(MODAL_TYPES.POST_DETAIL);
    expect(useModalStore.getState().modalProps).toEqual({ postId: 'shared-post' });
    expect(container).toBeEmptyDOMElement();
  });
});
