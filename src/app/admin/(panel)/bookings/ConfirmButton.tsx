"use client";

type Props = {
  action: (formData: FormData) => Promise<void>;
  value: string;
  label: string;
  message: string;
  tone?: "default" | "danger";
};

export default function ConfirmButton({ action, value, label, message, tone = "default" }: Props) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      <input type="hidden" name="value" value={value} />
      <button type="submit" className={`btn btn-sm w-full ${tone === "danger" ? "btn-danger" : "btn-secondary"}`}>
        {label}
      </button>
    </form>
  );
}
