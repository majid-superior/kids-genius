import { useEffect, useId, useRef } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";

const ModalDialog = ({
  open,
  onClose,
  title,
  maxWidthClass = "max-w-lg",
  preventClose = false,
  children,
}) => {
  const dialogRef = useRef(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const isOutside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    );
  };

  const handlePointerDown = (e) => {
    const dialog = dialogRef.current;
    if (preventClose || !dialog || "closedBy" in HTMLDialogElement.prototype)
      return;
    pressedOutsideRef.current = isOutside(e, dialog);
  };

  const handlePointerUp = (e) => {
    const dialog = dialogRef.current;
    if (preventClose || !dialog || "closedBy" in HTMLDialogElement.prototype)
      return;
    if (pressedOutsideRef.current && isOutside(e, dialog)) {
      dialog.close();
    }
    pressedOutsideRef.current = false;
  };

  const handleCancel = (e) => {
    if (preventClose) {
      e.preventDefault();
    }
  };

  const handleNativeClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
    }
    onClose?.();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...{ closedby: preventClose ? "none" : "any" }}
      onCancel={handleCancel}
      onClose={handleNativeClose}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className={`m-auto w-[calc(100%-1rem)] sm:w-[calc(100%-2rem)] ${maxWidthClass} rounded-2xl sm:rounded-3xl bg-white p-0 text-left shadow-2xl border-2 border-indigo-200 overflow-hidden`}
    >
      <div className="flex items-center justify-between gap-3 border-b-2 border-indigo-50 bg-[#F8FAFF] px-4 py-3 sm:px-6 sm:py-4">
        <h2
          id={titleId}
          className="font-display text-lg sm:text-2xl font-extrabold text-slate-900"
        >
          {title}
        </h2>
        <button
          type="button"
          aria-label="Close dialog"
          disabled={preventClose}
          onClick={() => {
            if (!preventClose) dialogRef.current?.close();
          }}
          className="inline-flex shrink-0 items-center justify-center h-9 w-9 sm:h-10 sm:w-10 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <XMarkIcon className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="p-4 sm:p-6 max-h-[85vh] overflow-y-auto">
        {open ? children : null}
      </div>
    </dialog>
  );
};

export default ModalDialog;
