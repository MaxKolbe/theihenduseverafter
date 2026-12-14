/** Round × button in a dialog's top-right corner. */
export default function CloseButton({ onClick, label, disabled }: { onClick: () => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      disabled={disabled}
      className="absolute top-3 right-3 grid size-10 place-items-center rounded-full text-burgundy transition-colors hover:bg-blush/50 disabled:opacity-40"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 fill-none stroke-current stroke-[1.5]">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}
