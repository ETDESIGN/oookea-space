"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Eye,
  Loader2,
  Paperclip,
  RefreshCw,
  Send,
} from "lucide-react";

export interface SendInvoiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoiceId: string | null;
  invoiceNumber?: string;
  invoiceStatus?: string;
  defaultEmail?: string;
  defaultCc?: string;
  onSent?: () => void;
}

interface PreviewState {
  from: string;
  to: string;
  cc: string;
  subject: string;
  publicUrl: string;
  portalUrl: string;
  html: string;
  attachmentFilename: string;
  smtpConfigured: boolean;
}

export function SendInvoiceDialog({
  open,
  onOpenChange,
  invoiceId,
  invoiceNumber,
  invoiceStatus,
  defaultEmail,
  defaultCc = "E@oookea.com",
  onSent,
}: SendInvoiceDialogProps) {
  const [to, setTo] = useState("");
  const [cc, setCc] = useState(defaultCc);
  const [subject, setSubject] = useState("");
  const [customMessage, setCustomMessage] = useState("");
  const [markSent, setMarkSent] = useState(true);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentResult, setSentResult] = useState<{
    to: string;
    cc: string | null;
    publicUrl: string;
  } | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const loadPreview = useCallback(
    async (opts?: { overrideMsg?: string; overrideSubject?: string }) => {
      if (!invoiceId) return;
      const token =
        typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : "";
      setLoadingPreview(true);
      setError(null);
      try {
        const res = await fetch("/api/invoices/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token,
            invoiceId,
            to: to || defaultEmail || undefined,
            cc,
            subject: opts?.overrideSubject !== undefined ? opts.overrideSubject : subject || undefined,
            customMessage:
              opts?.overrideMsg !== undefined ? opts.overrideMsg : customMessage || undefined,
            previewOnly: true,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || "Failed to build email preview");
          return;
        }
        setPreview(json);
        if (!to && json.to) setTo(json.to);
        if (!subject && json.subject) setSubject(json.subject);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Network error");
      } finally {
        setLoadingPreview(false);
      }
    },
    [invoiceId, to, defaultEmail, cc, subject, customMessage]
  );

  useEffect(() => {
    if (open && invoiceId) {
      setTo(defaultEmail || "");
      setCc(defaultCc || "E@oookea.com");
      setSubject("");
      setCustomMessage("");
      setMarkSent(true);
      setError(null);
      setSentResult(null);
      setPreview(null);
    }
  }, [open, invoiceId, defaultEmail, defaultCc]);

  useEffect(() => {
    if (open && invoiceId && preview === null && !loadingPreview && !error) {
      loadPreview({ overrideMsg: "", overrideSubject: "" });
    }
  }, [open, invoiceId, preview, loadingPreview, error, loadPreview]);

  const handleSend = async () => {
    if (!invoiceId) return;
    if (!to.trim()) {
      setError("Recipient email is required.");
      return;
    }
    const token =
      typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : "";
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/invoices/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          invoiceId,
          to: to.trim(),
          cc: cc.trim(),
          subject: subject.trim() || undefined,
          customMessage: customMessage.trim() || undefined,
          markSent,
          previewOnly: false,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to send invoice email");
        return;
      }
      setSentResult({
        to: json.to,
        cc: json.cc,
        publicUrl: json.publicUrl,
      });
      onSent?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while sending");
    } finally {
      setSending(false);
    }
  };

  const handleCopyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      /* ignore */
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-4 w-4 text-primary" />
            Send Invoice Email {invoiceNumber ? `(${invoiceNumber})` : ""}
          </DialogTitle>
          <DialogDescription>
            Sends from <span className="font-mono text-foreground">dereck@oookea.com</span> with the PDF invoice attached and a direct no-login payment link.
          </DialogDescription>
        </DialogHeader>

        {sentResult ? (
          <div className="space-y-4 py-4">
            <div className="flex items-start gap-3 rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/10 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#22C55E]" />
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-foreground">Invoice email sent</p>
                <p className="text-muted-foreground">
                  Delivered to <span className="font-mono text-foreground">{sentResult.to}</span>
                  {sentResult.cc ? (
                    <>
                      {" (CC: "}<span className="font-mono text-foreground">{sentResult.cc}</span>)
                    </>
                  ) : null}
                  {" with PDF attached."}
                </p>
              </div>
            </div>
            <div className="rounded-lg border border-border bg-muted/40 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Direct No-Login Payment Link
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <code className="flex-1 truncate rounded bg-background px-2.5 py-1.5 text-xs text-foreground border border-border">
                  {sentResult.publicUrl}
                </code>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopyUrl(sentResult.publicUrl)}
                  className="gap-1.5 shrink-0"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedUrl ? "Copied" : "Copy"}
                </Button>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => onOpenChange(false)}>Done</Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-4 py-2">
            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {preview && !preview.smtpConfigured && (
              <div className="flex items-start gap-2 rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3 text-xs text-foreground">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                <span>
                  SMTP env vars (<code>SMTP_USER</code> / <code>SMTP_PASS</code>) are not configured on this server yet — preview works, sending will require SMTP credentials.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label>To (Client Email)</Label>
                <Input
                  type="email"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  placeholder="client@company.com"
                  className="border-border"
                />
              </div>
              <div className="grid gap-1.5">
                <Label>CC</Label>
                <Input
                  type="text"
                  value={cc}
                  onChange={(e) => setCc(e.target.value)}
                  placeholder="E@oookea.com"
                  className="border-border"
                />
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label>Subject</Label>
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Invoice INV-..."
                className="border-border"
              />
            </div>

            <div className="grid gap-1.5">
              <div className="flex items-center justify-between">
                <Label>Personal Note (optional)</Label>
                <button
                  type="button"
                  onClick={() => loadPreview()}
                  disabled={loadingPreview}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <RefreshCw className={`h-3 w-3 ${loadingPreview ? "animate-spin" : ""}`} />
                  Refresh preview
                </button>
              </div>
              <textarea
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                rows={2}
                placeholder="Leave blank for the standard invoice message, or add a personal note…"
                className="flex w-full rounded-lg border border-input bg-card px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            {invoiceStatus === "draft" && (
              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={markSent}
                  onChange={(e) => setMarkSent(e.target.checked)}
                  className="rounded border-border"
                />
                <span>
                  Automatically mark invoice status as <strong className="text-foreground">Sent</strong> (required for the no-login payment link to go live)
                </span>
              </label>
            )}

            {/* Live Email Preview */}
            <div className="rounded-xl border border-border overflow-hidden bg-muted/30">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3.5 py-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <Eye className="h-3.5 w-3.5 text-primary" />
                  Email Preview
                </span>
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <Paperclip className="h-3.5 w-3.5" />
                  {preview?.attachmentFilename || `${invoiceNumber || "invoice"}.pdf`}
                </span>
              </div>
              {loadingPreview && !preview ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : preview ? (
                <iframe
                  title="Invoice Email Preview"
                  srcDoc={preview.html}
                  className="h-[360px] w-full bg-white"
                  sandbox="allow-popups allow-popups-to-escape-sandbox"
                />
              ) : (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  Preview unavailable
                </div>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)} disabled={sending}>
                Cancel
              </Button>
              <Button
                className="gap-2 bg-primary hover:bg-primary/90"
                onClick={handleSend}
                disabled={sending || !to.trim()}
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {sending ? "Sending PDF + Email…" : "Send Invoice Email"}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
