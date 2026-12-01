#!/usr/bin/env node
/* Builds the 7 Days of Rethinking emails as HTML for MailerLite's Custom HTML editor.
 *   node content/mailerlite/build.js            -> English (content/seven-days-emails.md)
 *   node content/mailerlite/build.js fr          -> content/seven-days-emails.fr.md
 * Writes content/mailerlite/<lang>/day-1.html ... day-7.html.
 * Paste each file into its MailerLite automation email (Custom HTML editor).
 * Same look as the quiz welcome email (i18n/emailjs-template.html): tables and inline styles. */
const fs = require("fs");
const path = require("path");

const lang = process.argv[2] || "en";
// Second argument "brevo": Brevo's unsubscribe tag, output to content/brevo/<lang>/ plus subjects.json.
const BREVO = process.argv[3] === "brevo";
const UNSUB = BREVO ? "{{ unsubscribe }}" : "{$unsubscribe}";
const ROOT = path.join(__dirname, "..");
const src = path.join(ROOT, lang === "en" ? "seven-days-emails.md" : `seven-days-emails.${lang}.md`);
const out = BREVO ? path.join(ROOT, "brevo", lang) : path.join(__dirname, lang);
fs.mkdirSync(out, { recursive: true });
const meta = [];

const SITE = "https://rethinking-africa-with-dr-damola.vercel.app"; // switch to https://rethinkingafrica.africa once the domain points at Vercel
const CHANNEL = "https://www.youtube.com/@DrDamola.Africa?sub_confirmation=1";
const TRAINED_AWAY = "https://www.youtube.com/watch?v=owr3DiASlmk";
const RTL = lang === "ar";
const ALIGN = RTL ? "right" : "left";

// Words that change per language (labels in the markdown and the fixed parts of the layout).
const L = {
  en: { subject: "Subject", preview: "Preview", question: ["Today's question:", "So here is the last question:"], tomorrow: "Tomorrow:", deeper: "Go deeper:", sign: "Dr Damola",
        button: "Watch on YouTube", footer: "You are receiving this because you joined Rethinking Africa with Dr. Damola.", unsub: "Unsubscribe" },
  fr: { subject: "Objet", preview: "Aperçu", question: ["La question du jour :", "Voici donc la dernière question :"], tomorrow: "Demain :", deeper: "Pour aller plus loin :", sign: "Dr Damola",
        button: "Regarder sur YouTube", footer: "Vous recevez cet e-mail parce que vous avez rejoint Rethinking Africa with Dr. Damola.", unsub: "Se désabonner" },
  ha: { subject: "Batu", preview: "Hangen farko", question: ["Tambayar yau:", "To ga tambaya ta ƙarshe:"], tomorrow: "Gobe:", deeper: "Don ƙarin bayani:", sign: "Dakta Damola",
        button: "Kalla a YouTube", footer: "Kana karɓar wannan imel ne saboda ka shiga Rethinking Africa with Dr. Damola.", unsub: "Cire sunanka" },
  ar: { subject: "الموضوع", preview: "المعاينة", question: ["سؤال اليوم:", "إذن هذا هو السؤال الأخير:"], tomorrow: "غدًا:", deeper: "للتعمّق أكثر:", sign: "الدكتورة دامولا",
        button: "شاهد على YouTube", footer: "تصلك هذه الرسالة لأنك انضممت إلى Rethinking Africa with Dr. Damola.", unsub: "إلغاء الاشتراك" },
  sw: { subject: "Kichwa", preview: "Muhtasari", question: ["Swali la leo:", "Basi hili ndilo swali la mwisho:"], tomorrow: "Kesho:", deeper: "Soma zaidi:", sign: "Dkt. Damola",
        button: "Tazama kwenye YouTube", footer: "Unapokea barua pepe hii kwa sababu ulijiunga na Rethinking Africa with Dr. Damola.", unsub: "Jiondoe" },
};
const W = L[lang] || L.en;

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const md = fs.readFileSync(src, "utf8").replace(/\r\n/g, "\n").replace(/<!--[\s\S]*?-->/g, "");
const days = md.split(/^## /m).slice(1).filter((s) => /\d/.test(s.split("\n")[0]));

days.forEach((block, i) => {
  const n = i + 1;
  const lines = block.split("\n");
  const field = (key) => lines.findIndex((l) => l.startsWith(key) && /^[^:]+:/.test(l));
  const value = (idx) => (idx < 0 ? "" : lines[idx].replace(/^[^:]+:\s*/, "").trim());
  const subject = value(field(W.subject));
  const preview = value(field(W.preview));
  if (!subject || !preview) throw new Error(`day ${n}: subject or preview line not found`);
  // Body: everything after the Preview line, up to the closing rule.
  const start = field(W.preview) + 1;
  const body = lines.slice(start).join("\n").split(/\n---/)[0].trim();
  const paras = body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    .filter((p) => !/^\{Watch youtube\}/i.test(p) && !/^\[www\./.test(p) && !/^\{Watch youtube\}\n\[www\./i.test(p));

  const P = (html, style = "") => `            <p style="margin:0 0 16px;${style}">${html}</p>\n`;
  let html = "";
  let askNext = false;
  for (const p of paras) {
    const text = esc(p).replace(/\n/g, "<br>");
    if (askNext) {
      html += `            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F7F1E3" style="margin:0 0 18px;background-color:#F7F1E3;border-radius:12px;border-${ALIGN}:4px solid #E8A11C;">
              <tr><td style="padding:18px 22px;text-align:${ALIGN};font-size:19px;line-height:1.45;font-weight:bold;color:#1D2A57;">${text}</td></tr>
            </table>\n`;
      askNext = false;
    } else if (W.question.includes(p)) {
      html += P(text, "font-family:Arial,Helvetica,sans-serif;font-size:13px;font-weight:bold;text-transform:uppercase;letter-spacing:.04em;color:#865B0A;margin-top:28px;margin-bottom:8px;");
      askNext = true;
    } else if (p === W.sign) {
      html += `            <p style="margin:28px 0 2px;padding-top:20px;border-top:1px solid #E6DFD1;font-size:20px;font-weight:bold;color:#1D2A57;">${text}</p>
            <p dir="ltr" style="margin:0 0 22px;font-family:Arial,Helvetica,sans-serif;font-size:14px;text-align:${ALIGN};"><a href="${SITE}" style="color:#1D2A57;font-weight:bold;text-decoration:none;">Rethinking Africa with Dr. Damola</a></p>\n`;
    } else if (p.startsWith(W.tomorrow)) {
      html += P(text, "font-style:italic;color:#865B0A;");
    } else if (p.startsWith(W.deeper)) {
      html += P(`<a href="${TRAINED_AWAY}" style="color:#1D2A57;font-weight:bold;">${text}</a>`);
    } else {
      html += P(text);
    }
  }

  const doc = `<!DOCTYPE html>
<html lang="${lang}"${RTL ? ' dir="rtl"' : ""}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F7F1E3;">
<!-- 7 Days of Rethinking, ${lang.toUpperCase()} day ${n}. Subject: ${esc(subject)}
     Generated by content/mailerlite/build.js from ${path.basename(src)}. -->
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${esc(preview)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F7F1E3" style="background-color:#F7F1E3;">
  <tr>
    <td align="center" style="padding:24px 12px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="width:100%;max-width:600px;background-color:#FFFFFF;border:1px solid #E6DFD1;border-radius:16px;overflow:hidden;">
        <tr>
          <td bgcolor="#1D2A57" style="background-color:#1D2A57;line-height:0;font-size:0;">
            <img src="${SITE}/assets/email-header.png" width="600" alt="Rethinking Africa with Dr. Damola" style="display:block;width:100%;max-width:600px;height:auto;border:0;color:#F7F1E3;font-family:Georgia,serif;font-size:18px;line-height:1.4;">
          </td>
        </tr>
        <tr>
          <td${RTL ? ' dir="rtl"' : ""} style="padding:32px 32px 8px;font-family:Georgia,'Times New Roman',serif;font-size:17px;line-height:1.65;color:#2A3350;text-align:${ALIGN};">
${html}
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="${ALIGN}" style="margin:0 0 28px;">
              <tr>
                <td bgcolor="#E8A11C" style="background-color:#E8A11C;border-radius:10px;">
                  <a href="${CHANNEL}" style="display:inline-block;padding:13px 22px;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:bold;color:#141D3D;text-decoration:none;">${W.button}</a>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
        <tr>
          <td style="padding:18px 24px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#6B6F80;text-align:center;">
            ${W.footer}<br>
            Rethinking Africa with Dr. Damola &middot; Plot 4, Block 30, Opeyemi Crescent, Magodo GRA 1, Lagos, Nigeria<br>
            <a href="${UNSUB}" style="color:#6B6F80;text-decoration:underline;">${W.unsub}</a>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>
`;
  // Brevo: first name if known, otherwise just "Hello," (MailerLite's {$name} means nothing there).
  const final = BREVO ? doc.replace(/ \{\$name\}/g, "{% if contact.FIRSTNAME %} {{ contact.FIRSTNAME }}{% endif %}") : doc;
  fs.writeFileSync(path.join(out, `day-${n}.html`), final, "utf8");
  meta.push({ day: n, subject, preview });
  console.log(`day ${n}: ${subject} | ${paras.length} paragraphs`);
});
if (BREVO) fs.writeFileSync(path.join(out, "subjects.json"), JSON.stringify(meta, null, 2) + "\n", "utf8");
