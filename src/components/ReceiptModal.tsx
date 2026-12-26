import React, { useState } from 'react';
import { CheckCircle2, Printer, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency, formatDateTime } from '../lib/format';
import { AppSettings, Sale } from '../types';

type PaperWidth = '80mm' | '58mm';

const PAPER_STORAGE_KEY = 'billiards_ticket_width';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function buildThermalTicketHtml(
  sale: Sale,
  settings: AppSettings,
  paperWidth: PaperWidth,
): string {
  const sym = settings.currency_symbol;
  const isSmall = paperWidth === '58mm';
  const innerWidth = isSmall ? '52mm' : '72mm';
  const baseFont = isSmall ? '10.5px' : '12px';

  const itemsHtml = [
    ...(sale.table_amount > 0
      ? [
          `
          <div class="item-block">
            <div class="item-row">
              <span class="item-title">Tiempo de mesa (${sale.table_minutes} min)</span>
              <span class="item-price">${escapeHtml(formatCurrency(sale.table_amount, sym))}</span>
            </div>
            ${sale.table_number ? `<div class="item-meta">MESA ${sale.table_number}</div>` : ''}
            <div class="item-sub">${escapeHtml(sale.customer_name)}</div>
          </div>`,
        ]
      : []),
    ...(sale.items || []).map(
      (item) => `
        <div class="item-block">
          <div class="item-row">
            <span class="item-title">${item.quantity}x ${escapeHtml(item.product_name)}</span>
            <span class="item-price">${escapeHtml(formatCurrency(item.subtotal, sym))}</span>
          </div>
          <div class="item-sub">${escapeHtml(item.category)} • ${escapeHtml(formatCurrency(item.unit_price, sym))} c/u</div>
        </div>`,
    ),
  ].join('<div class="sep-dashed"></div>');

  const serviceBadge = sale.table_number ? `MESA ${sale.table_number}` : 'BARRA / POS';

  const discountRow =
    sale.discount_amount > 0
      ? `<div class="tot-row"><span>Subtotal</span><span class="val">${escapeHtml(formatCurrency(sale.subtotal + sale.discount_amount, sym))}</span></div>
         <div class="tot-row"><span>Descuento</span><span class="val">-${escapeHtml(formatCurrency(sale.discount_amount, sym))}</span></div>`
      : '';

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <title>Ticket ${escapeHtml(sale.ticket_number)}</title>
    <style id="dynamic-page-size">
      @page {
        size: ${paperWidth} auto;
        margin: 0mm;
      }
    </style>
    <style>
      * {
        box-sizing: border-box;
        margin: 0;
        padding: 0;
      }
      html, body {
        width: ${paperWidth};
        margin: 0;
        padding: 0;
        background: #ffffff;
        color: #000000;
        font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
        font-size: ${baseFont};
        line-height: 1.35;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .page-wrap {
        width: ${paperWidth};
        padding: 2mm 0 4mm;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .ticket {
        width: ${innerWidth};
        margin: 0 auto;
        padding: 4mm 3mm 5mm;
        border: 1.5px dashed #111111;
        border-top: none;
        background: #ffffff;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .ticket-num {
        text-align: center;
        font-size: ${isSmall ? '20px' : '26px'};
        font-weight: 900;
        letter-spacing: -0.5px;
        line-height: 1.1;
      }
      .ticket-date {
        text-align: center;
        font-size: ${isSmall ? '9.5px' : '10.5px'};
        color: #111111;
        margin-top: 4px;
      }
      .ticket-biz {
        text-align: center;
        font-size: ${isSmall ? '9px' : '10px'};
        color: #222222;
        margin-top: 2px;
      }
      .sep-dashed {
        border-top: 1.2px dashed #111111;
        margin: 7px 0;
      }
      .sep-solid {
        border-top: 1.4px solid #000000;
        margin: 7px 0;
      }
      .col-head {
        display: flex;
        justify-content: space-between;
        font-size: ${isSmall ? '8.5px' : '9.5px'};
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        margin-bottom: 6px;
      }
      .item-block {
        padding: 2px 0;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .item-row {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 6px;
      }
      .item-title {
        font-size: ${isSmall ? '11.5px' : '13px'};
        font-weight: 800;
        color: #000000;
        flex: 1;
        word-break: break-word;
      }
      .item-price {
        font-size: ${isSmall ? '11px' : '12.5px'};
        font-weight: 700;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      .item-meta {
        text-align: center;
        font-size: ${isSmall ? '10px' : '11.5px'};
        font-weight: 800;
        letter-spacing: 0.6px;
        margin-top: 4px;
        text-transform: uppercase;
      }
      .item-sub {
        text-align: center;
        font-size: ${isSmall ? '9px' : '10px'};
        font-style: italic;
        color: #111111;
        margin-top: 2px;
      }
      .service-line {
        text-align: center;
        font-size: ${isSmall ? '10px' : '11px'};
        font-weight: 800;
        letter-spacing: 0.6px;
        margin: 4px 0 2px;
      }
      .tot-row {
        display: flex;
        justify-content: space-between;
        font-size: ${isSmall ? '10px' : '11px'};
        margin: 2px 0;
      }
      .val {
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      .grand-total {
        display: flex;
        justify-content: space-between;
        font-size: ${isSmall ? '13.5px' : '15.5px'};
        font-weight: 900;
        margin-top: 3px;
      }
      .meta-info {
        display: flex;
        justify-content: space-between;
        font-size: ${isSmall ? '9px' : '10px'};
        color: #111111;
        margin-top: 2px;
      }
      .footer-name {
        text-align: center;
        font-size: ${isSmall ? '10px' : '11px'};
        font-weight: 700;
        margin-top: 6px;
      }
      .footer-msg {
        text-align: center;
        font-size: ${isSmall ? '8.5px' : '9.5px'};
        color: #222222;
        margin-top: 2px;
      }
    </style>
  </head>
  <body>
    <div class="page-wrap" id="measure-root">
      <div class="ticket">
        <div class="ticket-date">${escapeHtml(formatDateTime(sale.created_at))}</div>
        <div class="ticket-biz">${escapeHtml(settings.business_name)}</div>

        <div class="sep-dashed"></div>
        <div class="col-head">
          <span>CANT / PRODUCTO</span>
          <span>IMPORTE</span>
        </div>

        ${itemsHtml}

        <div class="sep-dashed"></div>
        <div class="service-line">${escapeHtml(serviceBadge)} • ${escapeHtml(sale.payment_method.toUpperCase())}</div>
        <div class="meta-info">
          <span>Cliente: ${escapeHtml(sale.customer_name)}</span>
          <span>RFC: ${escapeHtml(settings.tax_id)}</span>
        </div>

        <div class="sep-solid"></div>
        ${discountRow}
        <div class="grand-total">
          <span>TOTAL</span>
          <span class="val">${escapeHtml(formatCurrency(sale.total, sym))}</span>
        </div>

        <div class="sep-dashed"></div>
        <div class="footer-name">${escapeHtml(settings.business_name)}</div>
        <div class="footer-msg">${escapeHtml(settings.receipt_footer)}</div>
      </div>
    </div>
  </body>
</html>`;
}

export const ReceiptModal: React.FC = () => {
  const { lastReceipt, setLastReceipt, settings } = useApp();
  const [paperWidth, setPaperWidth] = useState<PaperWidth>(() => {
    try {
      const saved = localStorage.getItem(PAPER_STORAGE_KEY);
      return saved === '58mm' ? '58mm' : '80mm';
    } catch {
      return '80mm';
    }
  });

  if (!lastReceipt) return null;

  const sym = settings.currency_symbol;
  const serviceBadge = lastReceipt.table_number
    ? `MESA ${lastReceipt.table_number}`
    : 'BARRA / POS';

  const changePaperWidth = (width: PaperWidth) => {
    setPaperWidth(width);
    try {
      localStorage.setItem(PAPER_STORAGE_KEY, width);
    } catch {
      // ignore storage errors
    }
  };

  const handlePrint = () => {
    const html = buildThermalTicketHtml(lastReceipt, settings, paperWidth);

    // Creamos un iframe con el ancho REAL del rollo para medir exactamente el alto
    // del contenido y fijar @page { size: 80mm <altoExacto>mm; } — así NUNCA se
    // divide en 2 hojas aunque el pedido sea muy largo.
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.left = '-9999px';
    iframe.style.top = '0';
    iframe.style.width = paperWidth;
    iframe.style.height = '100px';
    iframe.style.border = '0';
    iframe.style.visibility = 'hidden';
    iframe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(iframe);

    const win = iframe.contentWindow;
    const doc = win?.document;
    if (!win || !doc) {
      document.body.removeChild(iframe);
      window.print();
      return;
    }

    doc.open();
    doc.write(html);
    doc.close();

    const cleanup = () => {
      window.setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 600);
    };

    win.onafterprint = cleanup;

    // Esperar a que el navegador calcule fuentes y saltos de línea reales
    window.setTimeout(() => {
      try {
        const root = doc.getElementById('measure-root');
        const measuredPx = root
          ? Math.max(root.scrollHeight, root.getBoundingClientRect().height)
          : doc.body.scrollHeight;

        // Conversión exacta px (96 dpi) -> mm + margen de seguridad inferior para corte
        const heightMm = Math.max(70, Math.ceil((measuredPx * 25.4) / 96) + 6);

        const pageStyle = doc.getElementById('dynamic-page-size');
        if (pageStyle) {
          pageStyle.textContent = `
            @page {
              size: ${paperWidth} ${heightMm}mm;
              margin: 0mm;
            }
            html, body {
              width: ${paperWidth} !important;
              height: ${heightMm}mm !important;
              overflow: hidden !important;
            }
          `;
        }

        // También ajustar la altura del iframe al alto exacto antes de imprimir
        iframe.style.height = `${heightMm}mm`;

        window.setTimeout(() => {
          try {
            win.focus();
            win.print();
          } finally {
            window.setTimeout(cleanup, 20000);
          }
        }, 80);
      } catch {
        cleanup();
      }
    }, 180);
  };

  return (
    <div
      id="receipt-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-surface-700 bg-surface-900 shadow-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-surface-700 px-5 py-4 print:hidden">
          <div className="flex items-center gap-2 text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
            <h3 className="font-bold text-white">Cobro completado</h3>
          </div>
          <button
            onClick={() => setLastReceipt(null)}
            className="rounded-lg p-1 text-slate-400 hover:bg-surface-800 hover:text-white"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Selector de ancho de rollo térmico */}
        <div className="flex shrink-0 items-center justify-between border-b border-surface-700/70 bg-surface-850 px-5 py-2.5 text-xs print:hidden">
          <span className="font-medium text-slate-300">Rollo térmico (1 hoja continua):</span>
          <div className="flex rounded-lg border border-surface-700 bg-surface-900 p-0.5">
            {(['58mm', '80mm'] as PaperWidth[]).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => changePaperWidth(w)}
                className={`rounded-md px-3 py-1 font-bold transition ${
                  paperWidth === w
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>

        {/* Vista previa idéntica al ticket impreso */}
        <div className="flex flex-1 justify-center overflow-y-auto bg-surface-950/70 px-4 py-4 print:overflow-visible print:bg-white print:p-0">
          <div
            id="thermal-ticket-area"
            className={`h-fit border-x border-b border-dashed border-black bg-white px-4 pb-5 pt-4 text-black shadow-lg print:shadow-none ${
              paperWidth === '58mm' ? 'w-[228px] text-[10.5px]' : 'w-[300px] text-xs'
            }`}
          >
            <div className="text-center">
              <div className="text-[11px] font-extrabold uppercase tracking-wide">
                {settings.business_name}
              </div>
              <div className="mt-0.5 text-[10.5px] text-neutral-900">
                {formatDateTime(lastReceipt.created_at)}
              </div>
            </div>

            <div className="my-2.5 border-t border-dashed border-black" />

            <div className="mb-1.5 flex justify-between text-[9.5px] font-extrabold uppercase tracking-wide">
              <span>CANT / PRODUCTO</span>
              <span>IMPORTE</span>
            </div>

            <div className="divide-y divide-dashed divide-black">
              {lastReceipt.table_amount > 0 && (
                <div className="py-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-extrabold">
                      Tiempo de mesa ({lastReceipt.table_minutes} min)
                    </span>
                    <span className="shrink-0 font-bold tabular-nums">
                      {formatCurrency(lastReceipt.table_amount, sym)}
                    </span>
                  </div>
                  {lastReceipt.table_number && (
                    <div className="mt-1 text-center text-[11px] font-extrabold uppercase tracking-wider">
                      MESA {lastReceipt.table_number}
                    </div>
                  )}
                  <div className="mt-0.5 text-center text-[10px] italic">
                    {lastReceipt.customer_name}
                  </div>
                </div>
              )}

              {lastReceipt.items?.map((item) => (
                <div key={item.id} className="py-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="break-words font-extrabold">
                      {item.quantity}x {item.product_name}
                    </span>
                    <span className="shrink-0 font-bold tabular-nums">
                      {formatCurrency(item.subtotal, sym)}
                    </span>
                  </div>
                  <div className="mt-0.5 text-center text-[10px] italic">
                    {item.category} • {formatCurrency(item.unit_price, sym)} c/u
                  </div>
                </div>
              ))}
            </div>

            <div className="my-2.5 border-t border-dashed border-black" />

            <div className="text-center text-[11px] font-extrabold uppercase tracking-wider">
              {serviceBadge} • {lastReceipt.payment_method}
            </div>
            <div className="mt-1 flex justify-between text-[10px]">
              <span className="truncate">Cliente: {lastReceipt.customer_name}</span>
              <span className="shrink-0">RFC: {settings.tax_id}</span>
            </div>

            <div className="my-2.5 border-t border-black" />

            <div className="space-y-1 text-[11px]">
              {lastReceipt.discount_amount > 0 && (
                <>
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="tabular-nums">
                      {formatCurrency(lastReceipt.subtotal + lastReceipt.discount_amount, sym)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Descuento</span>
                    <span className="tabular-nums">
                      -{formatCurrency(lastReceipt.discount_amount, sym)}
                    </span>
                  </div>
                </>
              )}
              <div className="flex justify-between pt-0.5 text-sm font-black">
                <span>TOTAL</span>
                <span className="tabular-nums">{formatCurrency(lastReceipt.total, sym)}</span>
              </div>
            </div>

            <div className="my-2.5 border-t border-dashed border-black" />

            <div className="text-center">
              <div className="text-[11px] font-bold">{settings.business_name}</div>
              <div className="mt-0.5 text-[9.5px] text-neutral-800">{settings.receipt_footer}</div>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 gap-3 border-t border-surface-700 px-5 py-4 print:hidden">
          <button
            onClick={handlePrint}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-surface-600 bg-surface-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-surface-700"
          >
            <Printer className="h-4 w-4" />
            Imprimir ticket ({paperWidth})
          </button>
          <button
            onClick={() => setLastReceipt(null)}
            className="flex-1 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
};
