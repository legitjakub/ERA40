"use client";

import { useState } from "react";

/** The phone's own share sheet, or the address copied where there is none. */
export function ShareButton({ title, label, className }: { title: string; label: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = location.origin + location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // The reader closed the sheet: nothing to say.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <>
      <button type="button" className={className} onClick={share}>{copied ? "Odkaz zkopírován" : label}</button>
      <span className="visually-hidden" role="status">{copied ? "Odkaz zkopírován do schránky." : ""}</span>
    </>
  );
}
