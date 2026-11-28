"use client";

type Props = {
  action: (formData: FormData) => Promise<void>;
  value: string;
  label: string;
  message: string;
};

export default function ConfirmButton({ action, value, label, message }: Props) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      <input type="hidden" name="value" value={value} />
      <button type="submit" className="rounded-full border border-[#4A355B] px-4 py-1.5 text-xs text-[#4A355B] hover:bg-[#4A355B] hover:text-[#FFFCF4]">
        {label}
      </button>
    </form>
  );
}
