import { useEffect, useRef, type ReactNode } from 'react';

/** Dialogue modal natif : ouvert tant qu'il est monté, `onClose` aussi appelé sur Échap. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title}>
      <div className="dlg-head"><h2>{title}</h2></div>
      {children}
    </dialog>
  );
}
