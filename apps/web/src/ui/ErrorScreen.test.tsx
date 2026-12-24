import { fireEvent, render, screen } from '@testing-library/react';

import ErrorScreen from './ErrorScreen';

const refresh = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

describe('ErrorScreen', () => {
  it('오류 문구를 보여 주고, 다시 시도하면 서버 화면을 새로 받고 오류 상태를 비운다', () => {
    const reset = jest.fn();
    render(<ErrorScreen error={new Error('불러오지 못했습니다')} resetErrorBoundary={reset} />);

    expect(screen.getByRole('heading', { name: '오류가 발생했습니다' })).toBeInTheDocument();
    expect(screen.getByText('불러오지 못했습니다')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
