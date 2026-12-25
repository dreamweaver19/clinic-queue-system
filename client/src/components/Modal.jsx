import { useRef, useEffect, useId } from "react";
import "../styles/modal.css";
export default function Modal({ isOpen, onClose, title, children, footer }) {
  const ref = useRef(),
    id = useId();
  useEffect(() => {
    if (!isOpen) return;
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, [isOpen]);
  if (!isOpen) return null;
  return (
    <dialog
      className="modal-content"
      aria-labelledby={id}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <header className="modal-header">
        <h3 className="modal-title" id={id}>
          {title}
        </h3>
        <button
          className="modal-close"
          onClick={() => onClose()}
          aria-label="Close"
        >
          ×
        </button>
      </header>
      <div className="modal-body">{children}</div>
      {footer && <footer className="modal-footer">{footer}</footer>}
    </dialog>
  );
}
