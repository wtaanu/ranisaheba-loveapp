import nodemailer from "nodemailer";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const host = process.env.EMAIL_HOST;
  const port = Number(process.env.EMAIL_PORT || 465);
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  const fallbackRecipients = process.env.LOVE_APP_TO_EMAIL
    ? process.env.LOVE_APP_TO_EMAIL.split(",")
        .map(function (value) {
          return value.trim();
        })
        .filter(Boolean)
    : [];

  if (!host || !port || !user || !pass) {
    res.status(500).json({
      error:
        "Missing SMTP configuration. Set EMAIL_HOST, EMAIL_PORT, EMAIL_USER, and EMAIL_PASS.",
    });
    return;
  }

  try {
    const {
      recipients,
      subject,
      body,
      partnerName,
      acceptedAt,
      eventType,
      metadata,
    } = req.body || {};

    const to = Array.isArray(recipients) && recipients.length
      ? recipients
      : fallbackRecipients;

    if (!to.length || !subject || !body) {
      res.status(400).json({
        error: "recipients, subject, and body are required.",
      });
      return;
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass,
      },
    });

    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #2f1720;">
        <h2 style="margin-bottom: 8px;">${escapeHtml(subject)}</h2>
        <p style="margin-top: 0;">Event type: <strong>${escapeHtml(eventType || "general")}</strong></p>
        <p><strong>For:</strong> ${escapeHtml(partnerName || "Someone special")}</p>
        <p><strong>Created at:</strong> ${escapeHtml(acceptedAt || new Date().toISOString())}</p>
        <hr style="border: none; border-top: 1px solid #f1d7dd; margin: 24px 0;" />
        <pre style="white-space: pre-wrap; font-family: Arial, sans-serif;">${escapeHtml(body)}</pre>
        ${
          metadata
            ? `<pre style="white-space: pre-wrap; font-family: Arial, sans-serif; margin-top: 24px; background: #fff6f7; padding: 16px; border-radius: 12px;">${escapeHtml(
                JSON.stringify(metadata, null, 2)
              )}</pre>`
            : ""
        }
      </div>
    `;

    await transporter.sendMail({
      from: user,
      to: to.join(", "),
      subject,
      text: body,
      html,
    });

    res.status(200).json({ ok: true });
  } catch (error) {
    res.status(500).json({
      error: "Unexpected email error.",
      details: error instanceof Error ? error.message : String(error),
    });
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
