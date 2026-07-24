import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, FileText, Download, Trash2, X, Send, CheckCircle2 } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useAuth } from "@/hooks/useAuth";
import {
  useInvoices, useCreateInvoice, useUpdateInvoiceStatus, useDeleteInvoice,
  type InvoiceItem, type Invoice,
} from "@/hooks/useInvoices";
import { generateInvoicePdf, uploadInvoicePdf, downloadBlob } from "@/lib/invoice-pdf";

export const Route = createFileRoute("/invoices")({
  head: () => ({
    meta: [
      { title: "الفواتير — Smart Wallet Pro AI" },
      { name: "description", content: "أنشئ فواتير باحترافية مع PDF و QR وتتبع حالتها." },
    ],
  }),
  component: InvoicesPage,
});

const statusLabels: Record<Invoice["status"], string> = {
  draft: "مسودة", sent: "مُرسلة", paid: "مدفوعة", overdue: "متأخرة", cancelled: "ملغاة",
};
const statusStyle: Record<Invoice["status"], string> = {
  paid: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  sent: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  overdue: "bg-rose-500/15 text-rose-400 border-rose-500/30",
  draft: "bg-muted/40 text-muted-foreground border-border",
  cancelled: "bg-muted/40 text-muted-foreground border-border",
};

function InvoicesPage() {
  const { user } = useAuth();
  const { data: invoices = [], isLoading } = useInvoices();
  const create = useCreateInvoice();
  const setStatus = useUpdateInvoiceStatus();
  const del = useDeleteInvoice();
  const [open, setOpen] = useState(false);

  if (!user) {
    return (
      <DashboardLayout title="الفواتير" subtitle="سجّل الدخول لإدارة فواتيرك">
        <div className="card-glass rounded-2xl p-10 text-center">
          <FileText className="w-8 h-8 mx-auto mb-3 text-primary" />
          <div className="font-display font-bold mb-2">نظام الفواتير</div>
          <p className="text-sm text-muted-foreground mb-4">أنشئ فواتير احترافية بـ PDF و QR وأرسلها لعملائك.</p>
          <Link to="/auth" className="inline-block gradient-primary text-primary-foreground text-sm font-semibold px-5 py-2 rounded-full shadow-glow">
            تسجيل الدخول
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const total = invoices.reduce((s, i) => s + i.total, 0);
  const paid = invoices.filter((i) => i.status === "paid").reduce((s, i) => s + i.total, 0);
  const pending = total - paid;

  async function handleExportPdf(inv: Invoice) {
    const blob = await generateInvoicePdf(inv);
    downloadBlob(blob, `${inv.number}.pdf`);
    const url = await uploadInvoicePdf(inv, blob);
    if (url) setStatus.mutate({ id: inv.id, status: inv.status === "draft" ? "sent" : inv.status, pdf_url: url });
  }

  async function handleSendEmail(inv: Invoice) {
    if (!inv.client_email) { alert("لا يوجد بريد للعميل."); return; }
    const blob = await generateInvoicePdf(inv);
    const url = await uploadInvoicePdf(inv, blob);
    setStatus.mutate({ id: inv.id, status: "sent", pdf_url: url ?? undefined });
    const subject = encodeURIComponent(`فاتورة ${inv.number}`);
    const body = encodeURIComponent(
      `مرحباً ${inv.client_name}،\n\nنرفق فاتورتكم رقم ${inv.number} بمبلغ ${inv.total.toFixed(2)} ${inv.currency}.\n\n${url ? `رابط PDF: ${url}\n` : ""}\nشكراً.`
    );
    window.location.href = `mailto:${inv.client_email}?subject=${subject}&body=${body}`;
  }

  return (
    <DashboardLayout
      title="الفواتير"
      subtitle="أدر فواتير عملائك وتابع المدفوعات"
      actions={
        <button onClick={() => setOpen(true)}
          className="flex items-center gap-2 gradient-primary text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-full shadow-glow">
          <Plus className="w-4 h-4" /> فاتورة جديدة
        </button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard label="إجمالي الفواتير" value={total} tone="gradient-text" />
        <StatCard label="المحصّل" value={paid} tone="text-emerald-400" />
        <StatCard label="المستحق" value={pending} tone="text-amber-400" />
      </div>

      {isLoading && <div className="text-center py-10 text-muted-foreground text-sm">جاري التحميل...</div>}

      {!isLoading && invoices.length === 0 && (
        <div className="card-glass rounded-2xl p-10 text-center">
          <FileText className="w-8 h-8 mx-auto mb-3 text-primary" />
          <div className="font-display font-bold mb-2">لا توجد فواتير بعد</div>
          <p className="text-sm text-muted-foreground mb-4">أنشئ أول فاتورة لعملائك.</p>
          <button onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 gradient-primary text-primary-foreground text-sm font-semibold px-5 py-2 rounded-full shadow-glow">
            <Plus className="w-4 h-4" /> فاتورة جديدة
          </button>
        </div>
      )}

      {invoices.length > 0 && (
        <div className="card-glass rounded-2xl overflow-x-auto">
          <table className="w-full text-sm min-w-[720px]">
            <thead className="bg-background/40 text-xs text-muted-foreground">
              <tr>
                <th className="text-right px-5 py-3 font-semibold">الرقم</th>
                <th className="text-right px-5 py-3 font-semibold">العميل</th>
                <th className="text-right px-5 py-3 font-semibold">الاستحقاق</th>
                <th className="text-right px-5 py-3 font-semibold">المبلغ</th>
                <th className="text-right px-5 py-3 font-semibold">الحالة</th>
                <th className="text-right px-5 py-3 font-semibold">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id} className="border-t border-border/50 hover:bg-background/30 transition">
                  <td className="px-5 py-3 font-mono text-xs">{inv.number}</td>
                  <td className="px-5 py-3 font-semibold">{inv.client_name}</td>
                  <td className="px-5 py-3 text-muted-foreground">{inv.due_date ?? "—"}</td>
                  <td className="px-5 py-3 font-bold">{inv.total.toLocaleString("ar-EG")} {inv.currency}</td>
                  <td className="px-5 py-3">
                    <span className={`px-3 py-1 rounded-full text-[11px] border ${statusStyle[inv.status]}`}>
                      {statusLabels[inv.status]}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex gap-1.5">
                      <IconBtn title="تنزيل PDF" onClick={() => handleExportPdf(inv)}>
                        <Download className="w-3.5 h-3.5" />
                      </IconBtn>
                      <IconBtn title="إرسال بالبريد" onClick={() => handleSendEmail(inv)}>
                        <Send className="w-3.5 h-3.5" />
                      </IconBtn>
                      {inv.status !== "paid" && (
                        <IconBtn title="وضع كمدفوعة" onClick={() => setStatus.mutate({ id: inv.id, status: "paid" })}>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        </IconBtn>
                      )}
                      <IconBtn title="حذف" onClick={() => { if (confirm(`حذف ${inv.number}؟`)) del.mutate(inv.id); }}>
                        <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                      </IconBtn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {open && <NewInvoiceDialog onClose={() => setOpen(false)} onCreate={(v) => create.mutateAsync(v).then(() => setOpen(false))} pending={create.isPending} />}
    </DashboardLayout>
  );
}

function StatCard({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="card-glass rounded-2xl p-5">
      <div className="text-xs text-muted-foreground mb-1">{label}</div>
      <div className={`text-2xl font-display font-bold ${tone}`}>
        {value.toLocaleString("ar-EG")} ج.م
      </div>
    </div>
  );
}

function IconBtn({ children, onClick, title }: { children: React.ReactNode; onClick: () => void; title: string }) {
  return (
    <button onClick={onClick} title={title}
      className="w-8 h-8 rounded-lg bg-background/60 border border-border grid place-items-center hover:bg-muted transition">
      {children}
    </button>
  );
}

function NewInvoiceDialog({
  onClose, onCreate, pending,
}: {
  onClose: () => void;
  onCreate: (v: {
    client_name: string; client_email?: string; items: InvoiceItem[];
    tax_rate?: number; due_date?: string | null; notes?: string;
  }) => Promise<any>;
  pending: boolean;
}) {
  const [client_name, setName] = useState("");
  const [client_email, setEmail] = useState("");
  const [due_date, setDue] = useState("");
  const [tax_rate, setTax] = useState("15");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<InvoiceItem[]>([{ description: "", quantity: 1, unit_price: 0 }]);

  const subtotal = items.reduce((s, i) => s + Number(i.quantity) * Number(i.unit_price), 0);
  const total = subtotal * (1 + Number(tax_rate) / 100);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur p-4 overflow-y-auto">
      <div className="card-glass rounded-2xl p-6 w-full max-w-2xl my-8">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-display font-bold text-lg">فاتورة جديدة</h3>
          <button onClick={onClose} className="w-8 h-8 grid place-items-center rounded-lg hover:bg-muted">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onCreate({
              client_name, client_email: client_email || undefined,
              items: items.filter((i) => i.description),
              tax_rate: Number(tax_rate),
              due_date: due_date || null,
              notes: notes || undefined,
            });
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <Input label="اسم العميل" required value={client_name} onChange={setName} />
            <Input label="بريد العميل" value={client_email} onChange={setEmail} type="email" />
            <Input label="تاريخ الاستحقاق" value={due_date} onChange={setDue} type="date" />
            <Input label="نسبة الضريبة %" value={tax_rate} onChange={setTax} type="number" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs text-muted-foreground">البنود</label>
              <button type="button" onClick={() => setItems([...items, { description: "", quantity: 1, unit_price: 0 }])}
                className="text-xs text-primary hover:underline">+ بند</button>
            </div>
            <div className="space-y-2">
              {items.map((it, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_70px_100px_28px] gap-2">
                  <input placeholder="الوصف" value={it.description}
                    onChange={(e) => { const c = [...items]; c[idx].description = e.target.value; setItems(c); }}
                    className="bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary" />
                  <input type="number" placeholder="الكمية" value={it.quantity}
                    onChange={(e) => { const c = [...items]; c[idx].quantity = Number(e.target.value); setItems(c); }}
                    className="bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary" />
                  <input type="number" placeholder="السعر" value={it.unit_price}
                    onChange={(e) => { const c = [...items]; c[idx].unit_price = Number(e.target.value); setItems(c); }}
                    className="bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary" />
                  <button type="button" onClick={() => setItems(items.filter((_, i) => i !== idx))}
                    className="grid place-items-center rounded-lg hover:bg-rose-500/20 text-rose-400" disabled={items.length === 1}>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1 block">ملاحظات</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2}
              className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary" />
          </div>

          <div className="flex items-center justify-between border-t border-border/50 pt-3">
            <div className="text-xs text-muted-foreground">
              الفرعي: {subtotal.toFixed(2)} · ضريبة: {(total - subtotal).toFixed(2)}
            </div>
            <div className="font-display font-bold gradient-text">
              الإجمالي: {total.toFixed(2)} ج.م
            </div>
          </div>

          <button type="submit" disabled={pending}
            className="w-full py-2.5 rounded-lg gradient-primary text-primary-foreground font-semibold text-sm shadow-glow disabled:opacity-50">
            {pending ? "جاري الحفظ..." : "إنشاء الفاتورة"}
          </button>
        </form>
      </div>
    </div>
  );
}

function Input({ label, value, onChange, required, type = "text" }:
  { label: string; value: string; onChange: (v: string) => void; required?: boolean; type?: string }) {
  return (
    <div>
      <label className="text-xs text-muted-foreground mb-1 block">{label}</label>
      <input required={required} type={type} value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full bg-background/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-primary" />
    </div>
  );
}
