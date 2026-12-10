"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, QrCode, Smartphone, X } from "lucide-react";

export function MobileQrButton({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setUrl(window.location.origin);
    }
  }, []);

  useEffect(() => {
    if (!open || !url) return;
    QRCode.toDataURL(url, {
      width: 260,
      margin: 2,
      color: {
        dark: "#071426",
        light: "#ffffff",
      },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [open, url]);

  const copyLink = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          compact
            ? "p-2 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] transition"
            : "px-3 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0f233e] border border-slate-200 transition inline-flex items-center gap-1.5"
        }
        title="Open QR Code for mobile/tablet access"
        aria-label="Open Mobile QR Code"
      >
        <QrCode className="w-4 h-4" />
        {!compact && <span className="hidden sm:inline">Mobile QR</span>}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="algox-card rounded-3xl max-w-sm w-full p-6 space-y-4 text-[var(--text-primary)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">Open on Any Device</h3>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Scan with your phone or tablet camera
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)]"
                aria-label="Close QR modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-center">
              {qrDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qrDataUrl} alt="ALGOX Access QR Code" className="w-52 h-52" />
              ) : (
                <div className="w-52 h-52 flex items-center justify-center text-xs text-slate-400">
                  Generating QR...
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                Target URL (editable for LAN IP or Vercel domain)
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs outline-none focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={copyLink}
                  className="px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 inline-flex items-center gap-1"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
