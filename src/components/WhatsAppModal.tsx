import { Check, Copy, ExternalLink, MessageCircle, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createWhatsAppUrl, normalizePhoneWA } from '../lib/automation';

interface WhatsAppModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  studentName: string;
  studentClass: string;
  guardianName?: string;
  initialPhone: string;
  initialMessage: string;
  onMarkSent: (phoneUsed: string) => Promise<void>;
}

export function WhatsAppModal({
  open,
  onClose,
  title,
  studentName,
  studentClass,
  guardianName,
  initialPhone,
  initialMessage,
  onMarkSent,
}: WhatsAppModalProps) {
  const [phone, setPhone] = useState(initialPhone);
  const [message, setMessage] = useState(initialMessage);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setPhone(initialPhone);
      setMessage(initialMessage);
      setCopied(false);
    }
  }, [open, initialPhone, initialMessage]);

  if (!open) return null;

  const normalized = normalizePhoneWA(phone);
  const waHref = createWhatsAppUrl(phone, message);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored cleanly
    }
  };

  const handleSendClick = async () => {
    setSaving(true);
    try {
      await onMarkSent(phone);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wa-modal-title"
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xl flex flex-col max-h-[90vh]"
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="wa-modal-title" className="text-lg font-bold text-slate-900">
              {title}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {studentName} · Kelas {studentClass}
              {guardianName ? ` · Wali: ${guardianName}` : ''}
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup dialog"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          <div>
            <label
              htmlFor="wa-phone-input"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Nomor WhatsApp Orang Tua / Wali Murid
            </label>
            <input
              id="wa-phone-input"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Contoh: 081272001234"
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
            />
            <p className="text-xs text-slate-500 mt-1">
              {normalized
                ? `Format tujuan WhatsApp: +${normalized}`
                : 'Belum ada nomor wali murid. Anda tetap dapat membuka WhatsApp dan memilih kontak manual.'}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="wa-message-area"
                className="text-xs font-medium text-slate-700"
              >
                Pratinjau Pesan Laporan Otomatis
              </label>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Tersalin' : 'Salin Teks'}</span>
              </button>
            </div>
            <textarea
              id="wa-message-area"
              rows={11}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-3 text-sm leading-relaxed border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            Tutup
          </button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => void handleSendClick()}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{saving ? 'Mencatat...' : 'Buka WhatsApp & Tandai Dilaporkan'}</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-85" />
          </a>
        </div>
      </div>
    </div>
  );
}
