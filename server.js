import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import nodemailer from "nodemailer";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const env = loadEnv(path.join(__dirname, ".env.local"));
const port = Number(process.env.PORT || 3000);

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".webp": "image/webp",
};

const server = http.createServer(async function (req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "POST" && url.pathname === "/api/send-love-mail") {
    await handleEmail(req, res);
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  serveStatic(url.pathname, res, req.method);
});

server.listen(port, function () {
  console.log(`Love app running at http://localhost:${port}/for-my-jaan`);
});

function serveStatic(requestPath, res, method) {
  const safePath = sanitizePath(requestPath);
  let filePath = path.join(__dirname, safePath);

  if (
    requestPath === "/" ||
    requestPath === "/for-my-jaan" ||
    requestPath === "/for-my-jaan/" ||
    !path.extname(requestPath)
  ) {
    filePath = path.join(__dirname, "index.html");
  }

  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, function (error, data) {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": mimeTypes[ext] || "application/octet-stream",
    });

    if (method === "HEAD") {
      res.end();
      return;
    }

    res.end(data);
  });
}

async function handleEmail(req, res) {
  try {
    const body = await readJson(req);
    const recipients = Array.isArray(body.recipients) && body.recipients.length
      ? body.recipients
      : String(env.LOVE_APP_TO_EMAIL || "")
          .split(",")
          .map(function (value) {
            return value.trim();
          })
          .filter(Boolean);

    if (!env.EMAIL_HOST || !env.EMAIL_PORT || !env.EMAIL_USER || !env.EMAIL_PASS) {
      respondJson(res, 500, {
        error: "Missing SMTP configuration in .env.local",
      });
      return;
    }

    if (!recipients.length || !body.subject || !body.body) {
      respondJson(res, 400, {
        error: "recipients, subject, and body are required.",
      });
      return;
    }

    const transporter = nodemailer.createTransport({
      host: env.EMAIL_HOST,
      port: Number(env.EMAIL_PORT),
      secure: Number(env.EMAIL_PORT) === 465,
      auth: {
        user: env.EMAIL_USER,
        pass: env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      from: env.EMAIL_USER,
      to: recipients.join(", "),
      subject: body.subject,
      text: body.body,
      html: buildEmailHtml(body),
    });

    respondJson(res, 200, { ok: true });
  } catch (error) {
    respondJson(res, 500, {
      error: "Unexpected email error.",
      details: error instanceof Error ? error.message : String(error),
    });
  }
}

function buildEmailHtml(body) {
  const eventType = String(body.eventType || "general");
  const title = getEmailTitle(eventType, body.subject);
  const subtitle = getEmailSubtitle(eventType, body.partnerName);
  const accentCopy = getAccentCopy(eventType);
  const metaRows = getMetaRows(eventType, body.metadata);

  return `
    <div style="margin:0; padding:32px 16px; background:#fff1f4; font-family:Arial,sans-serif; color:#3a1720;">
      <div style="max-width:680px; margin:0 auto; background:#ffffff; border:1px solid #f3c7d0; border-radius:28px; overflow:hidden; box-shadow:0 20px 60px rgba(124,37,61,0.14);">
        <div style="padding:32px; background:#a61f42; background-image:linear-gradient(135deg,#c93f5b 0%,#8d1736 100%); color:#ffffff !important;">
          <div style="font-size:12px; letter-spacing:0.28em; text-transform:uppercase; opacity:0.95; color:#ffffff !important;">Red hugs, kisses, and love</div>
          <h1 style="margin:14px 0 10px; font-size:34px; line-height:1.05; font-family:Georgia,serif; font-weight:700; color:#ffffff !important;">${escapeHtml(title)}</h1>
          <p style="margin:0; font-size:16px; line-height:1.7; color:#fff4f7 !important;">${escapeHtml(subtitle)}</p>
        </div>
        <div style="padding:28px 32px 32px;">
          <div style="margin-bottom:22px; padding:18px 20px; background:#fff4f6; border:1px solid #f7d4dc; border-radius:18px;">
            <div style="font-size:12px; letter-spacing:0.22em; text-transform:uppercase; color:#b0304b; margin-bottom:8px;">Love note</div>
            <div style="font-size:16px; line-height:1.8; color:#57212d; white-space:pre-wrap;">${escapeHtml(body.body || "")}</div>
          </div>
          ${
            metaRows
              ? `<div style="margin-bottom:22px;">
                  <div style="font-size:12px; letter-spacing:0.22em; text-transform:uppercase; color:#b0304b; margin-bottom:12px;">Moment details</div>
                  <table role="presentation" style="width:100%; border-collapse:separate; border-spacing:0 10px;">
                    ${metaRows}
                  </table>
                </div>`
              : ""
          }
          <div style="padding:18px 20px; border-radius:18px; background:linear-gradient(135deg,#fff0f2 0%,#ffe2e8 100%); border:1px solid #f5c7d3;">
            <div style="font-size:12px; letter-spacing:0.22em; text-transform:uppercase; color:#b0304b; margin-bottom:8px;">Hugs and kisses</div>
            <div style="font-size:15px; line-height:1.8; color:#57212d;">${escapeHtml(accentCopy)}</div>
          </div>
          <div style="margin-top:24px; font-size:12px; color:#99606e;">
            Created at ${escapeHtml(formatTimestamp(body.acceptedAt || new Date().toISOString()))}
          </div>
        </div>
      </div>
    </div>
  `;
}

function getEmailTitle(eventType, fallbackSubject) {
  if (eventType === "missMeter") {
    return "A little wave of missing you arrived";
  }

  if (eventType === "quizPlayed") {
    return "Your love percentage was just updated";
  }

  if (eventType === "inviteAccepted") {
    return "The date answer has arrived";
  }

  return fallbackSubject || "Love app update";
}

function getEmailSubtitle(eventType, partnerName) {
  const name = partnerName || "someone special";

  if (eventType === "missMeter") {
    return `${name} just sent a soft reminder that distance is losing badly to love.`;
  }

  if (eventType === "quizPlayed") {
    return `${name} just played the love quiz, and the result came wrapped in red feelings.`;
  }

  if (eventType === "inviteAccepted") {
    return `${name} answered the date question, and this message is carrying the joy.`;
  }

  return `A sweet little update from the love app for ${name}.`;
}

function getAccentCopy(eventType) {
  if (eventType === "missMeter") {
    return "If missing could blush, it would look like this email. Red hugs, softer kisses, and one more reason to close the distance soon.";
  }

  if (eventType === "quizPlayed") {
    return "A love percentage is just a number until it is filled with real longing, real care, and the kind of kisses that make the rest of the day glow.";
  }

  if (eventType === "inviteAccepted") {
    return "Some yes answers deserve more than a notification. They deserve red roses, slower hugs, warmer hands, and kisses that feel like home.";
  }

  return "A beautiful little reminder that love looks better when it is expressed gently, openly, and with a little red romance.";
}

function getMetaRows(eventType, metadata) {
  if (!metadata || typeof metadata !== "object") {
    return "";
  }

  const rows = [];

  if (eventType === "missMeter") {
    rows.push(createMetaRow("Miss meter", `${metadata.missValue ?? "-"}%`));
    rows.push(createMetaRow("Note", metadata.note || "No extra note left this time."));
  }

  if (eventType === "quizPlayed") {
    rows.push(createMetaRow("Love percentage", `${metadata.lovePercent ?? "-"}%`));
  }

  if (rows.length === 0) {
    Object.entries(metadata).forEach(function ([key, value]) {
      rows.push(createMetaRow(toLabel(key), value == null || value === "" ? "-" : String(value)));
    });
  }

  return rows.join("");
}

function createMetaRow(label, value) {
  return `
    <tr>
      <td style="width:180px; padding:14px 16px; border-radius:14px 0 0 14px; background:#fff5f7; color:#a12f49; font-weight:700;">${escapeHtml(label)}</td>
      <td style="padding:14px 16px; border-radius:0 14px 14px 0; background:#fffafb; color:#4d1f2a;">${escapeHtml(value)}</td>
    </tr>
  `;
}

function toLabel(value) {
  return String(value)
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .replace(/^./, function (char) {
      return char.toUpperCase();
    });
}

function formatTimestamp(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function respondJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
  });
  res.end(JSON.stringify(payload));
}

function readJson(req) {
  return new Promise(function (resolve, reject) {
    let raw = "";
    req.on("data", function (chunk) {
      raw += chunk;
    });
    req.on("end", function () {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function sanitizePath(requestPath) {
  const decoded = decodeURIComponent(requestPath);
  const cleaned = decoded.replace(/^\/+/, "");
  return cleaned || "index.html";
}

function loadEnv(filePath) {
  const output = {};

  if (!fs.existsSync(filePath)) {
    return output;
  }

  const content = fs.readFileSync(filePath, "utf8");
  content.split(/\r?\n/).forEach(function (line) {
    if (!line || line.trim().startsWith("#")) {
      return;
    }

    const separatorIndex = line.indexOf("=");
    if (separatorIndex === -1) {
      return;
    }

    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim();
    output[key] = value;
    process.env[key] = value;
  });

  return output;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
