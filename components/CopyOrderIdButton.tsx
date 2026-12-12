"use client";

import { useState } from "react";

type CopyOrderIdButtonProps = {
  orderId: string;
};

export default function CopyOrderIdButton({
  orderId,
}: CopyOrderIdButtonProps) {
  const [message, setMessage] = useState("");

  async function copyOrderId() {
    try {
      await navigator.clipboard.writeText(orderId);
      setMessage("Order ID copié.");
    } catch {
      setMessage("Copie impossible. Sélectionnez et copiez l’Order ID.");
    }
  }

  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        onClick={copyOrderId}
        className="rounded-full border border-[#DCD6CE] px-4 py-2 text-xs font-semibold text-[#1F1F1F] transition-colors hover:bg-[#F3EFEB]"
      >
        Copier l’Order ID
      </button>
      <span aria-live="polite" className="text-xs text-[#6B655F]">
        {message}
      </span>
    </div>
  );
}
