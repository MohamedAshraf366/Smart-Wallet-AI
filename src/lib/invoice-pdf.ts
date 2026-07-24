import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import type { Invoice } from "@/hooks/useInvoices";
import { supabase } from "@/integrations/supabase/client";

export async function generateInvoicePdf(inv: Invoice): Promise<Blob> {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();

  doc.setFillColor(139, 92, 246);
  doc.rect(0, 0, W, 80, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.text("INVOICE", 40, 50);
  doc.setFontSize(12);
  doc.text(inv.number, W - 40, 50, { align: "right" });

  doc.setTextColor(30, 30, 30);
  doc.setFontSize(11);
  let y = 120;
  doc.text(`Bill To: ${inv.client_name}`, 40, y);
  if (inv.client_email) { y += 16; doc.text(inv.client_email, 40, y); }
  y += 16;
  doc.text(`Issue: ${inv.issue_date}`, 40, y);
  if (inv.due_date) { y += 16; doc.text(`Due: ${inv.due_date}`, 40, y); }

  // Items
  y += 30;
  doc.setFillColor(240, 240, 245);
  doc.rect(40, y, W - 80, 24, "F");
  doc.setFontSize(10);
  doc.text("Description", 50, y + 16);
  doc.text("Qty", 340, y + 16);
  doc.text("Price", 400, y + 16);
  doc.text("Total", 490, y + 16);
  y += 30;

  for (const it of inv.items) {
    doc.text(String(it.description).slice(0, 40), 50, y);
    doc.text(String(it.quantity), 340, y);
    doc.text(Number(it.unit_price).toFixed(2), 400, y);
    doc.text((it.quantity * it.unit_price).toFixed(2), 490, y);
    y += 20;
  }

  y += 20;
  doc.text(`Subtotal: ${inv.subtotal.toFixed(2)} ${inv.currency}`, W - 40, y, { align: "right" });
  y += 16;
  doc.text(`Tax (${inv.tax_rate}%): ${(inv.total - inv.subtotal).toFixed(2)} ${inv.currency}`, W - 40, y, { align: "right" });
  y += 20;
  doc.setFontSize(14);
  doc.setTextColor(139, 92, 246);
  doc.text(`TOTAL: ${inv.total.toFixed(2)} ${inv.currency}`, W - 40, y, { align: "right" });

  // QR code
  const qrData = JSON.stringify({ number: inv.number, total: inv.total, currency: inv.currency, client: inv.client_name });
  const qrDataUrl = await QRCode.toDataURL(qrData, { width: 200, margin: 1 });
  doc.addImage(qrDataUrl, "PNG", 40, y - 40, 80, 80);
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 130);
  doc.text("Scan to verify", 40, y + 55);

  if (inv.notes) {
    y += 80;
    doc.setTextColor(60, 60, 70);
    doc.setFontSize(10);
    doc.text(`Notes: ${inv.notes}`, 40, y);
  }

  return doc.output("blob");
}

export async function uploadInvoicePdf(inv: Invoice, blob: Blob): Promise<string | null> {
  const path = `${inv.user_id}/${inv.id}.pdf`;
  const { error } = await supabase.storage.from("invoices").upload(path, blob, {
    contentType: "application/pdf",
    upsert: true,
  });
  if (error) return null;
  const { data } = await supabase.storage.from("invoices").createSignedUrl(path, 60 * 60 * 24 * 30);
  return data?.signedUrl ?? null;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
