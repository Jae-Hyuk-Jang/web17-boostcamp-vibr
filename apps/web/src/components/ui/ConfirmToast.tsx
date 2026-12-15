import { toast } from 'react-toastify';
import Button from './Button';

export const showConfirmToast = (message: string, onConfirm: () => void) => {
  const ConfirmComponent = ({ closeToast }: { closeToast?: () => void }) => (
    <div className="flex flex-col items-center text-center gap-2 p-1 mx-auto">
      <p className="font-medium text-sm text-gray-800">{message}</p>
      <div className="flex justify-end gap-2 mt-1">
        <Button variant="secondary" size="sm" onClick={closeToast}>
          취소
        </Button>
        <Button
          variant="danger"
          size="sm"
          onClick={() => {
            onConfirm();
            closeToast?.();
          }}
        >
          확인
        </Button>
      </div>
    </div>
  );

  toast(<ConfirmComponent />, {
    position: 'top-center',
    autoClose: false,
    closeOnClick: false,
    draggable: false,
  });
};
