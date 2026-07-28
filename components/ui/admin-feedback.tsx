import { Button } from "@/components/ui/button";

export type AdminToastState = {
  tone: "success" | "error" | "info";
  message: string;
} | null;

export function AdminToast({ toast, onClose }: { toast: AdminToastState; onClose: () => void }) {
  if (!toast) return null;

  const toneClass = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    error: "border-red-200 bg-red-50 text-red-900",
    info: "border-sky-200 bg-sky-50 text-sky-900",
  }[toast.tone];

  return (
    <div className={`fixed right-5 top-5 z-[200] max-w-sm rounded-2xl border px-4 py-3 text-sm shadow-xl ${toneClass}`}>
      <div className="flex items-start gap-3">
        <div className="font-semibold">{toast.message}</div>
        <button className="ml-auto text-current opacity-60 hover:opacity-100" onClick={onClose} type="button">x</button>
      </div>
    </div>
  );
}

export function ConfirmActionDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  tone = "danger",
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: "danger" | "warning";
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[180] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[1.75rem] border border-stone-200 bg-white p-6 shadow-2xl">
        <p className={`text-xs font-black uppercase tracking-[0.2em] ${tone === "danger" ? "text-red-700" : "text-amber-700"}`}>Confirm Action</p>
        <h3 className="mt-2 text-xl font-black text-stone-950">{title}</h3>
        <p className="mt-2 text-sm leading-6 text-stone-600">{description}</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>Cancel</Button>
          <Button className={tone === "danger" ? "bg-red-700 text-white hover:bg-red-800" : "bg-stone-950 text-white hover:bg-stone-800"} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
