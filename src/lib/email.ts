import "server-only";
import { Resend } from "resend";
import { APP_NAME, appUrl, requireEnv } from "@/lib/env";
import { intlLocale, type Locale } from "@/i18n/config";
import { emailText } from "@/i18n/emails";
import { LEGAL_EMAIL } from "@/lib/legal";

let resendClient: Resend | null = null;

function resend(): Resend {
  if (!resendClient) resendClient = new Resend(requireEnv("RESEND_API_KEY"));
  return resendClient;
}

function fromAddress(): string {
  return process.env.EMAIL_FROM || `${APP_NAME} <hola@cloud.hidopastudio.com>`;
}

/**
 * Marca del fotógrafo en los correos que recibe su cliente: remitente,
 * encabezado (logo o nombre) y pie, sin Hi Dopa Cloud.
 */
export type EmailStudio = { name: string; logoUrl: string | null; replyTo?: string | null };

/** Remitente con el nombre del estudio y la dirección de la plataforma. */
export function studioFrom(name: string): string {
  const platform = fromAddress();
  const address = platform.match(/<([^>]+)>/)?.[1] ?? platform;
  const clean = name.replace(/["<>\r\n]/g, "").trim() || APP_NAME;
  return `"${clean}" <${address}>`;
}

/** Encabezado del correo: el logo del estudio (si lo subió) o su nombre. */
export function brandHeaderHtml(studio: EmailStudio): string {
  if (studio.logoUrl && /^https:\/\//.test(studio.logoUrl)) {
    return `<img src="${escapeHtml(studio.logoUrl)}" alt="${escapeHtml(studio.name)}" height="48" style="display:block;height:48px;max-width:220px;width:auto;border:0;margin:0 0 24px" />`;
  }
  return `<p style="margin:0 0 24px;font-weight:700;font-size:18px">${escapeHtml(studio.name)}</p>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function layout(locale: Locale, title: string, bodyHtml: string, studio?: EmailStudio): string {
  const header = studio ? brandHeaderHtml(studio) : `<p style="margin:0 0 24px;font-weight:700;font-size:18px">${escapeHtml(APP_NAME)}</p>`;
  const footer = studio ? escapeHtml(studio.name) : `${escapeHtml(APP_NAME)} · ${escapeHtml(appUrl())}`;
  return `<!doctype html>
<html lang="${locale}"><body style="margin:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:520px;background:#fff;border-radius:16px;padding:32px">
        <tr><td>
          ${header}
          <h1 style="margin:0 0 16px;font-size:22px">${escapeHtml(title)}</h1>
          ${bodyHtml}
        </td></tr>
      </table>
      <p style="color:#888;font-size:12px;margin-top:16px">${footer}</p>
    </td></tr>
  </table>
</body></html>`;
}

function button(href: string, label: string): string {
  return `<p style="margin:24px 0"><a href="${escapeHtml(href)}" style="background:#111;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;display:inline-block;font-weight:600">${escapeHtml(label)}</a></p>`;
}

async function send(opts: { to: string; subject: string; html: string; text: string; replyTo?: string | null; studio?: EmailStudio }) {
  const replyTo = opts.replyTo ?? opts.studio?.replyTo ?? undefined;
  const { error } = await resend().emails.send({
    from: opts.studio ? studioFrom(opts.studio.name) : fromAddress(),
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    text: opts.text,
    ...(replyTo ? { replyTo } : {}),
  });
  if (error) throw new Error(`Resend: ${error.message}`);
}

export async function sendClientAccessEmail(opts: {
  to: string;
  clientName: string;
  creatorName: string;
  creatorLogo?: string | null;
  link: string;
  replyTo?: string;
  locale: Locale;
}) {
  const m = emailText(opts.locale).access;
  const studio: EmailStudio = { name: opts.creatorName, logoUrl: opts.creatorLogo ?? null };
  const creator = escapeHtml(opts.creatorName);
  const html = layout(
    opts.locale,
    m.title(opts.clientName),
    `<p style="line-height:1.6">${m.bodyHtml(creator)}</p>
     ${button(opts.link, m.button)}
     <p style="color:#666;font-size:13px;line-height:1.5">${m.noteHtml(creator)}</p>`,
    studio,
  );
  await send({
    to: opts.to,
    subject: m.subject(opts.creatorName),
    html,
    text: m.text(opts.clientName, opts.creatorName, opts.link),
    replyTo: opts.replyTo,
    studio,
  });
}

/** Cambio de contraseña de un cliente, desde la dirección de su fotógrafo y con su marca. */
export async function sendClientRecoveryEmail(opts: { to: string; studio: EmailStudio; link: string; locale: Locale }) {
  const m = emailText(opts.locale).recovery;
  const html = layout(
    opts.locale,
    m.title,
    `<p style="line-height:1.6">${m.bodyHtml(escapeHtml(opts.studio.name))}</p>
     ${button(opts.link, m.button)}
     <p style="color:#666;font-size:13px;line-height:1.5">${escapeHtml(m.note)}</p>`,
    opts.studio,
  );
  await send({ to: opts.to, subject: m.subject(opts.studio.name), html, text: m.text(opts.studio.name, opts.link), studio: opts.studio });
}

export async function sendTrialEnding(opts: {
  to: string;
  businessName: string;
  planName: string;
  price: string;
  trialEndsAt: Date;
  locale: Locale;
}) {
  const m = emailText(opts.locale).trial;
  const date = new Intl.DateTimeFormat(intlLocale(opts.locale), { day: "numeric", month: "long", year: "numeric" }).format(
    opts.trialEndsAt,
  );
  const manage = appUrl("/dashboard/billing");
  const html = layout(
    opts.locale,
    m.title,
    `<p style="line-height:1.6">${m.bodyHtml(escapeHtml(opts.businessName), escapeHtml(date), escapeHtml(opts.price), escapeHtml(opts.planName))}</p>
     <p style="line-height:1.6">${m.changeHtml}</p>
     ${button(manage, m.button)}`,
  );
  await send({
    to: opts.to,
    subject: m.subject(APP_NAME, date),
    html,
    text: m.text(opts.businessName, date, opts.price, opts.planName, manage),
  });
}

export async function sendPaymentFailed(opts: { to: string; businessName: string; graceDays: number; locale: Locale }) {
  const m = emailText(opts.locale).paymentFailed;
  const manage = appUrl("/dashboard/billing");
  const html = layout(
    opts.locale,
    m.title,
    `<p style="line-height:1.6">${m.bodyHtml(escapeHtml(opts.businessName), opts.graceDays)}</p>
     ${button(manage, m.button)}`,
  );
  await send({ to: opts.to, subject: m.subject(APP_NAME), html, text: m.text(opts.businessName, opts.graceDays, manage) });
}

function longDate(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "long", year: "numeric" }).format(date);
}

function gb(bytes: number, locale: Locale): string {
  const n = bytes / 1024 ** 3;
  return `${new Intl.NumberFormat(intlLocale(locale), { maximumFractionDigits: n < 10 ? 1 : 0 }).format(n)} GB`;
}

/** La suscripción terminó y la cuenta pasó al plan Gratis. */
export async function sendDowngradedToFree(opts: {
  to: string;
  businessName: string;
  usedBytes: number;
  limitBytes: number;
  deadline: Date;
  locale: Locale;
}) {
  const m = emailText(opts.locale).freePlan;
  const link = appUrl("/dashboard/billing");
  const over = opts.usedBytes > opts.limitBytes;
  const used = gb(opts.usedBytes, opts.locale);
  const limit = gb(opts.limitBytes, opts.locale);
  const date = longDate(opts.deadline, opts.locale);
  const html = layout(
    opts.locale,
    m.downTitle,
    `<p style="line-height:1.6">${m.downBodyHtml(escapeHtml(opts.businessName))}</p>
     <p style="line-height:1.6">${over ? m.overHtml(escapeHtml(used), escapeHtml(limit), escapeHtml(date)) : m.fitsHtml}</p>
     ${button(link, m.downButton)}`,
  );
  await send({
    to: opts.to,
    subject: m.downSubject,
    html,
    text: m.downText(opts.businessName, over ? m.overText(used, limit, date) : "", link),
  });
}

/** Aviso previo: en unos días se borrarán los archivos más antiguos. */
export async function sendStoragePurgeWarning(opts: {
  to: string;
  businessName: string;
  usedBytes: number;
  limitBytes: number;
  purgeOn: Date;
  locale: Locale;
}) {
  const m = emailText(opts.locale).freePlan;
  const link = appUrl("/dashboard/billing");
  const used = gb(opts.usedBytes, opts.locale);
  const limit = gb(opts.limitBytes, opts.locale);
  const extra = gb(Math.max(0, opts.usedBytes - opts.limitBytes), opts.locale);
  const date = longDate(opts.purgeOn, opts.locale);
  const html = layout(
    opts.locale,
    m.warnTitle,
    `<p style="line-height:1.6">${m.warnBodyHtml(escapeHtml(opts.businessName), escapeHtml(used), escapeHtml(limit), escapeHtml(extra), escapeHtml(date))}</p>
     <p style="line-height:1.6">${m.warnActionsHtml}</p>
     ${button(link, m.warnButton)}`,
  );
  await send({
    to: opts.to,
    subject: m.warnSubject(date),
    html,
    text: m.warnText(opts.businessName, used, limit, extra, date, link),
  });
}

/** Resumen del borrado automático de archivos antiguos. */
export async function sendStoragePurged(opts: {
  to: string;
  businessName: string;
  count: number;
  freedBytes: number;
  limitBytes: number;
  locale: Locale;
}) {
  const m = emailText(opts.locale).freePlan;
  const link = appUrl("/dashboard");
  const freed = gb(opts.freedBytes, opts.locale);
  const limit = gb(opts.limitBytes, opts.locale);
  const html = layout(
    opts.locale,
    m.doneTitle,
    `<p style="line-height:1.6">${m.doneBodyHtml(escapeHtml(opts.businessName), opts.count, escapeHtml(freed), escapeHtml(limit))}</p>
     ${button(link, m.doneButton)}`,
  );
  await send({ to: opts.to, subject: m.doneSubject, html, text: m.doneText(opts.businessName, opts.count, freed, limit, link) });
}

/** Aviso al fotógrafo: su dominio propio quedó activo (lo revisa el cron). */
export async function sendDomainActiveEmail(opts: { to: string; businessName: string; domain: string; locale: Locale }) {
  const m = emailText(opts.locale).domainActive;
  const link = appUrl("/dashboard/brand");
  const html = layout(
    opts.locale,
    m.title,
    `<p style="line-height:1.6">${m.bodyHtml(escapeHtml(opts.businessName), escapeHtml(opts.domain))}</p>
     ${button(link, m.button)}`,
  );
  await send({ to: opts.to, subject: m.subject(opts.domain), html, text: m.text(opts.businessName, opts.domain, link) });
}

// ---------------------------------------------------------------------------
// Tienda de impresiones
// ---------------------------------------------------------------------------

type OrderEmailLine = { name: string; quantity: number; priceLabel: string };

function linesHtml(lines: OrderEmailLine[]): string {
  return `<table role="presentation" width="100%" style="border-collapse:collapse;margin:16px 0">${lines
    .map(
      (l) =>
        `<tr><td style="padding:6px 0;border-bottom:1px solid #eee">${escapeHtml(l.name)} × ${l.quantity}</td><td align="right" style="padding:6px 0;border-bottom:1px solid #eee">${escapeHtml(l.priceLabel)}</td></tr>`,
    )
    .join("")}</table>`;
}

export async function sendPrintOrderConfirmation(opts: {
  to: string;
  buyerName: string;
  businessName: string;
  reference: string;
  lines: OrderEmailLine[];
  totalLabel: string;
  orderLink: string;
  locale: Locale;
  studio?: EmailStudio;
}) {
  const m = emailText(opts.locale).order;
  const body = `
    <p>${m.confirmHelloHtml(escapeHtml(opts.buyerName), escapeHtml(opts.businessName))}</p>
    <p>${m.orderRefHtml(escapeHtml(opts.reference))}</p>
    ${linesHtml(opts.lines)}
    <p>${m.totalHtml(escapeHtml(opts.totalLabel))}</p>
    <p>${m.confirmNext}</p>
    ${button(opts.orderLink, m.viewOrder)}`;
  await send({
    to: opts.to,
    subject: m.confirmSubject(opts.reference),
    html: layout(opts.locale, m.confirmTitle, body, opts.studio),
    text: m.confirmText(opts.reference, opts.businessName, opts.totalLabel, opts.orderLink),
    studio: opts.studio,
  });
}

export async function sendPrintOrderShipped(opts: {
  to: string;
  buyerName: string;
  reference: string;
  tracking: { carrier: string | null; trackingNumber: string | null; trackingUrl: string | null }[];
  orderLink: string;
  locale: Locale;
  studio?: EmailStudio;
}) {
  const m = emailText(opts.locale).order;
  const list = opts.tracking
    .map((t) => {
      const label = escapeHtml(`${t.carrier ?? m.package} ${t.trackingNumber ?? ""}`.trim());
      return t.trackingUrl ? `<li><a href="${escapeHtml(t.trackingUrl)}">${label}</a></li>` : `<li>${label}</li>`;
    })
    .join("");
  await send({
    to: opts.to,
    subject: m.shippedSubject(opts.reference),
    html: layout(
      opts.locale,
      m.shippedTitle,
      `<p>${m.shippedHtml(escapeHtml(opts.buyerName), escapeHtml(opts.reference))}</p><ul>${list}</ul>${button(opts.orderLink, m.viewOrder)}`,
      opts.studio,
    ),
    text: m.shippedText(opts.reference, opts.tracking.map((t) => t.trackingUrl ?? t.trackingNumber).filter(Boolean).join(", ")),
    studio: opts.studio,
  });
}

export async function sendPrintOrderProblem(opts: {
  to: string;
  buyerName: string;
  reference: string;
  refunded: boolean;
  orderLink: string;
  locale: Locale;
  studio?: EmailStudio;
}) {
  const m = emailText(opts.locale).order;
  const msg = opts.refunded ? m.refunded : m.reviewing;
  await send({
    to: opts.to,
    subject: m.problemSubject(opts.reference, opts.refunded),
    html: layout(opts.locale, m.problemTitle, `<p>${escapeHtml(m.hello(opts.buyerName) + msg)}</p>${button(opts.orderLink, m.viewOrder)}`, opts.studio),
    text: m.problemText(opts.reference, msg),
    studio: opts.studio,
  });
}

export async function sendNewSaleToCreator(opts: {
  to: string;
  businessName: string;
  reference: string;
  galleryTitle: string | null;
  totalLabel: string;
  earningsLabel: string;
  locale: Locale;
}) {
  const m = emailText(opts.locale).sale;
  const gallery = opts.galleryTitle ?? m.yourGallery;
  await send({
    to: opts.to,
    subject: m.subject(opts.reference),
    html: layout(
      opts.locale,
      m.title,
      `<p>${m.bodyHtml(escapeHtml(opts.businessName), escapeHtml(gallery))}</p>
       <p>${m.amountsHtml(escapeHtml(opts.totalLabel), escapeHtml(opts.earningsLabel))}</p>
       <p>${m.next}</p>
       ${button(appUrl("/dashboard/orders"), m.button)}`,
    ),
    text: m.text(opts.reference, gallery, opts.totalLabel, opts.earningsLabel),
  });
}

// ---------------------------------------------------------------------------
// Crecimiento: lista de espera, embajadores y referidos
// ---------------------------------------------------------------------------

export async function sendWaitlistJoined(opts: { to: string; name: string; position: number; statusUrl: string; boostDays: number; locale: Locale }) {
  const m = emailText(opts.locale).waitlistJoined;
  const html = layout(
    opts.locale,
    m.title,
    `<p style="line-height:1.6">${m.bodyHtml(escapeHtml(opts.name), opts.position)}</p>
     <p style="line-height:1.6">${m.shareHtml(opts.boostDays)}</p>
     ${button(opts.statusUrl, m.button)}`,
  );
  await send({ to: opts.to, subject: m.subject(APP_NAME), html, text: m.text(opts.name, opts.position, opts.statusUrl) });
}

export async function sendWaitlistInvite(opts: { to: string; name: string; link: string; trialDays: number; locale: Locale }) {
  const m = emailText(opts.locale).waitlistInvite;
  const html = layout(
    opts.locale,
    m.title,
    `<p style="line-height:1.6">${m.bodyHtml(escapeHtml(opts.name))}</p>
     ${m.perksHtml(opts.trialDays)}
     ${button(opts.link, m.button)}
     <p style="line-height:1.6;color:#666;font-size:13px">${m.note}</p>`,
  );
  await send({ to: opts.to, subject: m.subject(APP_NAME), html, text: m.text(opts.name, opts.trialDays, opts.link) });
}

export async function sendAmbassadorReceived(opts: { to: string; name: string; locale: Locale }) {
  const m = emailText(opts.locale).ambassadorReceived;
  const html = layout(opts.locale, m.title, `<p style="line-height:1.6">${m.bodyHtml(escapeHtml(opts.name))}</p>`);
  await send({ to: opts.to, subject: m.subject(APP_NAME), html, text: m.text(opts.name) });
}

export async function sendAmbassadorApproved(opts: {
  to: string;
  name: string;
  tierLabel: string;
  planName: string;
  code: string;
  percent: number;
  hasAccount: boolean;
  locale: Locale;
}) {
  const m = emailText(opts.locale).ambassadorApproved;
  const link = appUrl("/dashboard/referidos");
  const html = layout(
    opts.locale,
    m.title,
    `<p style="line-height:1.6">${m.bodyHtml(escapeHtml(opts.name), escapeHtml(opts.tierLabel), escapeHtml(opts.planName), opts.percent)}</p>
     <p style="line-height:1.6">${m.codeHtml(escapeHtml(opts.code))}</p>
     ${m.rulesHtml}
     ${opts.hasAccount ? button(link, m.button) : `<p style="line-height:1.6">${m.newAccountNote}</p>`}`,
  );
  await send({
    to: opts.to,
    subject: m.subject(APP_NAME),
    html,
    text: m.text(opts.name, opts.tierLabel, opts.code, opts.percent, link),
  });
}

export async function sendReferralReward(opts: { to: string; name: string; amount: string; locale: Locale }) {
  const m = emailText(opts.locale).referralReward;
  const link = appUrl("/dashboard/referidos");
  const html = layout(
    opts.locale,
    m.title,
    `<p style="line-height:1.6">${m.bodyHtml(escapeHtml(opts.name), escapeHtml(opts.amount))}</p>
     ${button(link, m.button)}`,
  );
  await send({ to: opts.to, subject: m.subject, html, text: m.text(opts.name, opts.amount, link) });
}

/**
 * Aviso interno para los administradores de la plataforma (fraude, disputas,
 * pedidos retenidos). En español: lo lee Doug, no los fotógrafos ni sus clientes.
 */
export async function sendAdminAlert(opts: { to: string; subject: string; title: string; lines: string[]; link?: { href: string; label: string } }) {
  const body = opts.lines.map((l) => `<p>${escapeHtml(l)}</p>`).join("") + (opts.link ? button(opts.link.href, opts.link.label) : "");
  await send({
    to: opts.to,
    subject: opts.subject,
    html: layout("es", opts.title, body),
    text: [opts.title, "", ...opts.lines, ...(opts.link ? ["", `${opts.link.label}: ${opts.link.href}`] : [])].join("\n"),
  });
}

export type RiskSource = "booking" | "booking_upsell" | "invoice" | "print_order";

/** Aviso al fotógrafo sobre una disputa, un reembolso por fraude o la pausa de sus cobros. */
export type CreatorRiskNotice =
  | { kind: "dispute"; source: RiskSource; amount: string; reversed: string | null; held: boolean; dueBy: Date | null }
  | { kind: "won"; source: RiskSource; amount: string; restored: string | null }
  | { kind: "lost"; source: RiskSource; amount: string }
  | { kind: "fraud"; source: RiskSource; amount: string; reversed: string | null; bookingCancelled: boolean }
  | { kind: "paused" }
  | { kind: "resumed" };

/** Las respuestas llegan a hola@hidopacloud.com (pruebas de una disputa, dudas por la pausa). */
export async function sendCreatorRiskNotice(opts: { to: string; businessName: string; locale: Locale; notice: CreatorRiskNotice }) {
  const m = emailText(opts.locale).risk;
  const n = opts.notice;
  let subject: string;
  let title: string;
  let lines: string[];
  let href = appUrl("/dashboard");
  if (n.kind === "paused" || n.kind === "resumed") {
    subject = n.kind === "paused" ? m.pausedSubject : m.resumedSubject;
    title = n.kind === "paused" ? m.pausedTitle : m.resumedTitle;
    lines = n.kind === "paused" ? [m.pausedBody, m.pausedNext] : [m.resumedBody];
  } else {
    const source = m.source[n.source];
    href = appUrl(n.source === "print_order" ? "/dashboard/orders" : "/dashboard/bookings");
    if (n.kind === "dispute") {
      subject = m.disputeSubject(n.amount);
      title = m.disputeTitle;
      lines = [
        m.disputeBody(source, n.amount),
        n.reversed ? m.disputeReversed(n.reversed) : n.held ? m.disputeHeld : "",
        n.dueBy ? m.disputeEvidence(longDate(n.dueBy, opts.locale)) : m.disputeEvidenceNoDate,
      ];
    } else if (n.kind === "won") {
      subject = m.wonSubject(n.amount);
      title = m.wonTitle;
      lines = [m.wonBody(source, n.amount), n.restored ? m.wonRestored(n.restored) : ""];
    } else if (n.kind === "lost") {
      subject = m.lostSubject(n.amount);
      title = m.lostTitle;
      lines = [m.lostBody(source, n.amount)];
    } else {
      subject = m.fraudSubject(n.amount);
      title = m.fraudTitle;
      lines = [
        m.fraudBody(source, n.amount),
        n.reversed ? m.fraudReversed(n.reversed) : "",
        n.bookingCancelled ? m.fraudBookingCancelled : "",
        m.fraudAdvice,
      ];
    }
  }
  const all = [m.hello(opts.businessName), ...lines.filter(Boolean)];
  await send({
    to: opts.to,
    subject,
    html: layout(opts.locale, title, all.map((l) => `<p style="line-height:1.6">${escapeHtml(l)}</p>`).join("") + button(href, m.button)),
    text: [...all, "", `${m.button}: ${href}`].join("\n\n"),
    replyTo: LEGAL_EMAIL,
  });
}
