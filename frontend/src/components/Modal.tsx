import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Icon } from './icons';

interface ModalProps {
  title: string;
  eyebrow?: string;
  onClose: () => void;
  children: ReactNode;
}

/** A native modal dialog, which traps focus and closes on Escape. */
export function Modal({ title, eyebrow, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    if (dialog && !dialog.open) dialog.showModal();
    // Removing an open dialog from the page does not give focus back, so do it here
    return () => {
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="text-ink bg-paper max-h-[90vh] w-[min(32rem,calc(100vw-2rem))] rounded-lg p-0 shadow-2xl"
    >
      <div className="on-dark bg-ink text-paper flex items-start justify-between gap-4 px-6 py-5 sm:px-8">
        <div className="flex flex-col gap-1">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h2 id={titleId} className="text-[28px] leading-[34px]">
            {title}
          </h2>
        </div>
        <button type="button" onClick={onClose} className="btn-ghost size-11 shrink-0 !px-0">
          <Icon name="close" />
          <span className="sr-only">Close</span>
        </button>
      </div>
      <div className="flex flex-col gap-5 p-6 sm:p-8">{children}</div>
    </dialog>
  );
}
