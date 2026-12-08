"use client";

import { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import {
  DEFAULT_SENDER,
  type PaymentChannel,
  type PaymentChannelKind,
  type PaymentSettingsDoc,
} from "@/lib/payment-qr";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Plus, Trash2 } from "lucide-react";

const KIND_OPTIONS: { value: PaymentChannelKind; label: string }[] = [
  { value: "sepa", label: "Europe SEPA (IBAN + EPC QR)" },
  { value: "wise", label: "Wise Direct (Wisetag Link + QR)" },
  { value: "bank", label: "Hong Kong / Intl Bank Wire" },
  { value: "china_bank", label: "Mainland China Bank (ICBC / CNAPS)" },
  { value: "wechat", label: "WeChat Pay (QR Payload)" },
];

export function PaymentSettingsDialog({
  open,
  onOpenChange,
  settings,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: PaymentSettingsDoc | null | undefined;
}) {
  const savePay = useMutation(api.payment.savePaymentSettings);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState("channels");

  const [companyName, setCompanyName] = useState(DEFAULT_SENDER.companyName);
  const [companyTagline, setCompanyTagline] = useState(DEFAULT_SENDER.companyTagline);
  const [senderAddress, setSenderAddress] = useState(DEFAULT_SENDER.senderAddress);
  const [senderAddressCn, setSenderAddressCn] = useState(DEFAULT_SENDER.senderAddressCn);
  const [contactEmail, setContactEmail] = useState(DEFAULT_SENDER.contactEmail);
  const [ccEmail, setCcEmail] = useState(DEFAULT_SENDER.ccEmail);
  const [instructions, setInstructions] = useState("");
  const [defaultCurrency, setDefaultCurrency] = useState("CNY");
  const [channels, setChannels] = useState<PaymentChannel[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    setCompanyName(settings?.companyName || DEFAULT_SENDER.companyName);
    setCompanyTagline(settings?.companyTagline || DEFAULT_SENDER.companyTagline);
    setSenderAddress(settings?.senderAddress || DEFAULT_SENDER.senderAddress);
    setSenderAddressCn(settings?.senderAddressCn || DEFAULT_SENDER.senderAddressCn);
    setContactEmail(settings?.contactEmail || DEFAULT_SENDER.contactEmail);
    setCcEmail(settings?.ccEmail || DEFAULT_SENDER.ccEmail);
    setInstructions(
      settings?.instructions ||
        "Please include the invoice number as your payment reference so we can match your transfer right away."
    );
    setDefaultCurrency(settings?.defaultCurrency || "CNY");
    setChannels(settings?.channels ? settings.channels.map((c) => ({ ...c })) : []);
    setActiveIdx(0);
  }, [open, settings]);

  const updateChannel = (idx: number, patch: Partial<PaymentChannel>) => {
    setChannels((prev) => prev.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  };

  const addChannel = () => {
    const next: PaymentChannel = {
      id: `channel-${Date.now()}`,
      title: "New Payment Rail",
      subtitle: "",
      kind: "bank",
      currencies: ["USD"],
      enabled: true,
    };
    setChannels((prev) => [...prev, next]);
    setActiveIdx(channels.length);
  };

  const removeChannel = (idx: number) => {
    setChannels((prev) => prev.filter((_, i) => i !== idx));
    setActiveIdx((prev) => Math.max(0, prev - 1));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("oookea_session") || "" : "";
      const cleanedChannels = channels.map((c) => {
        const clean: PaymentChannel = {
          id: c.id,
          title: c.title.trim() || "Payment Method",
          kind: c.kind,
          currencies: c.currencies.length ? c.currencies : ["USD"],
          enabled: c.enabled !== false,
        };
        if (c.subtitle?.trim()) clean.subtitle = c.subtitle.trim();
        if (c.accountName?.trim()) clean.accountName = c.accountName.trim();
        if (c.bankName?.trim()) clean.bankName = c.bankName.trim();
        if (c.bankCode?.trim()) clean.bankCode = c.bankCode.trim();
        if (c.branchName?.trim()) clean.branchName = c.branchName.trim();
        if (c.branchCode?.trim()) clean.branchCode = c.branchCode.trim();
        if (c.branchAddress?.trim()) clean.branchAddress = c.branchAddress.trim();
        if (c.accountNumber?.trim()) clean.accountNumber = c.accountNumber.trim();
        if (c.swiftBic?.trim()) clean.swiftBic = c.swiftBic.trim();
        if (c.cnapsCode?.trim()) clean.cnapsCode = c.cnapsCode.trim();
        if (c.payUrl?.trim()) clean.payUrl = c.payUrl.trim();
        if (c.payHandle?.trim()) clean.payHandle = c.payHandle.trim();
        if (c.qrPayload?.trim()) clean.qrPayload = c.qrPayload.trim();
        if (c.note?.trim()) clean.note = c.note.trim();
        return clean;
      });

      await savePay({
        token,
        companyName: companyName.trim() || undefined,
        companyTagline: companyTagline.trim() || undefined,
        senderAddress: senderAddress.trim() || undefined,
        senderAddressCn: senderAddressCn.trim() || undefined,
        contactEmail: contactEmail.trim() || undefined,
        ccEmail: ccEmail.trim() || undefined,
        instructions: instructions.trim() || undefined,
        defaultCurrency: defaultCurrency || undefined,
        channels: cleanedChannels,
      });
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  const activeChannel = channels[activeIdx] ?? null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Payment Instructions &amp; Sender Details</DialogTitle>
          <DialogDescription>
            Shown on client invoices, hosted payment links, PDFs, and outgoing invoice emails.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={setTab} className="mt-1">
          <TabsList className="bg-muted">
            <TabsTrigger value="channels">Payment Rails ({channels.length})</TabsTrigger>
            <TabsTrigger value="sender">Oookea Sender &amp; Email</TabsTrigger>
          </TabsList>

          <TabsContent value="channels" className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {channels.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    idx === activeIdx
                      ? "border-primary bg-primary text-white"
                      : ch.enabled === false
                      ? "border-border bg-muted/40 text-muted-foreground line-through"
                      : "border-border bg-card text-foreground hover:bg-muted"
                  }`}
                >
                  {ch.title || `Rail ${idx + 1}`}
                </button>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addChannel}
                className="h-7 gap-1 border-dashed text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Add rail
              </Button>
            </div>

            {activeChannel ? (
              <div className="space-y-3 rounded-xl border border-border bg-background/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeChannel.enabled !== false}
                      onChange={(e) =>
                        updateChannel(activeIdx, { enabled: e.target.checked })
                      }
                    />
                    Visible to clients
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeChannel(activeIdx)}
                    className="h-7 gap-1 text-xs text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <Label>Title</Label>
                    <Input
                      value={activeChannel.title}
                      onChange={(e) =>
                        updateChannel(activeIdx, { title: e.target.value })
                      }
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label>Rail Type</Label>
                    <select
                      value={activeChannel.kind}
                      onChange={(e) =>
                        updateChannel(activeIdx, {
                          kind: e.target.value as PaymentChannelKind,
                        })
                      }
                      className="flex h-9 w-full rounded-lg border border-input bg-card px-3 py-1 text-sm"
                    >
                      {KIND_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <Label>Subtitle</Label>
                    <Input
                      value={activeChannel.subtitle || ""}
                      onChange={(e) =>
                        updateChannel(activeIdx, { subtitle: e.target.value })
                      }
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label>Currencies (comma-separated)</Label>
                    <Input
                      value={activeChannel.currencies.join(", ")}
                      onChange={(e) =>
                        updateChannel(activeIdx, {
                          currencies: e.target.value
                            .split(",")
                            .map((s) => s.trim().toUpperCase())
                            .filter(Boolean),
                        })
                      }
                      placeholder="EUR, HKD, USD, CNY"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <Label>Account Holder</Label>
                    <Input
                      value={activeChannel.accountName || ""}
                      onChange={(e) =>
                        updateChannel(activeIdx, { accountName: e.target.value })
                      }
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label>Bank Name</Label>
                    <Input
                      value={activeChannel.bankName || ""}
                      onChange={(e) =>
                        updateChannel(activeIdx, { bankName: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <Label>IBAN / Account / Card Number</Label>
                    <Input
                      value={activeChannel.accountNumber || ""}
                      onChange={(e) =>
                        updateChannel(activeIdx, { accountNumber: e.target.value })
                      }
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label>SWIFT / BIC</Label>
                    <Input
                      value={activeChannel.swiftBic || ""}
                      onChange={(e) =>
                        updateChannel(activeIdx, { swiftBic: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="grid gap-1.5">
                    <Label>Bank Code</Label>
                    <Input
                      value={activeChannel.bankCode || ""}
                      onChange={(e) =>
                        updateChannel(activeIdx, { bankCode: e.target.value })
                      }
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label>Branch Code</Label>
                    <Input
                      value={activeChannel.branchCode || ""}
                      onChange={(e) =>
                        updateChannel(activeIdx, { branchCode: e.target.value })
                      }
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label>CNAPS / 联行号</Label>
                    <Input
                      value={activeChannel.cnapsCode || ""}
                      onChange={(e) =>
                        updateChannel(activeIdx, { cnapsCode: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <Label>Branch Name (开户行)</Label>
                    <Input
                      value={activeChannel.branchName || ""}
                      onChange={(e) =>
                        updateChannel(activeIdx, { branchName: e.target.value })
                      }
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label>Branch / Bank Address</Label>
                    <Input
                      value={activeChannel.branchAddress || ""}
                      onChange={(e) =>
                        updateChannel(activeIdx, { branchAddress: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <Label>Pay Handle (Wisetag / WeChat Name)</Label>
                    <Input
                      value={activeChannel.payHandle || ""}
                      onChange={(e) =>
                        updateChannel(activeIdx, { payHandle: e.target.value })
                      }
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label>Direct Pay URL (Wise)</Label>
                    <Input
                      value={activeChannel.payUrl || ""}
                      onChange={(e) =>
                        updateChannel(activeIdx, { payUrl: e.target.value })
                      }
                    />
                  </div>
                </div>

                {activeChannel.kind === "wechat" && (
                  <div className="grid gap-1.5">
                    <Label>WeChat Pay QR Payload (wxp://…)</Label>
                    <Input
                      value={activeChannel.qrPayload || ""}
                      onChange={(e) =>
                        updateChannel(activeIdx, { qrPayload: e.target.value })
                      }
                      className="font-mono text-xs"
                    />
                  </div>
                )}

                <div className="grid gap-1.5">
                  <Label>Client Note</Label>
                  <textarea
                    value={activeChannel.note || ""}
                    onChange={(e) =>
                      updateChannel(activeIdx, { note: e.target.value })
                    }
                    rows={2}
                    className="flex w-full rounded-lg border border-input bg-card px-3 py-2 text-sm"
                  />
                </div>
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No payment rails configured yet. Click &ldquo;Add rail&rdquo; to add one.
              </p>
            )}
          </TabsContent>

          <TabsContent value="sender" className="mt-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label>Studio / Company Name</Label>
                <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label>Tagline</Label>
                <Input value={companyTagline} onChange={(e) => setCompanyTagline(e.target.value)} />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>Address (English — printed on PDF &amp; email)</Label>
              <textarea
                value={senderAddress}
                onChange={(e) => setSenderAddress(e.target.value)}
                rows={2}
                className="flex w-full rounded-lg border border-input bg-card px-3 py-2 text-sm"
              />
            </div>
            <div className="grid gap-1.5">
              <Label>Address (Chinese — shown on web invoice)</Label>
              <Input
                value={senderAddressCn}
                onChange={(e) => setSenderAddressCn(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label>From / Reply-To Email</Label>
                <Input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label>Invoice &amp; CC Email (printed on PDF)</Label>
                <Input value={ccEmail} onChange={(e) => setCcEmail(e.target.value)} />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>General Payment Note</Label>
              <textarea
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                rows={2}
                className="flex w-full rounded-lg border border-input bg-card px-3 py-2 text-sm"
              />
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button className="gap-2 bg-primary hover:bg-primary/90" onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save settings
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
