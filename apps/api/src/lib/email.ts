import { Resend } from "resend";
import { getEnv } from "./env.js";

export async function sendOtpEmail(
  to: string,
  code: string,
  instituteName: string
): Promise<boolean> {
  const env = getEnv();
  const apiKey = env.RESEND_API_KEY;
  const from = env.EMAIL_FROM || "noreply@alumni-connect.dev";

  if (!apiKey || apiKey.startsWith("re_xxx")) {
    console.log(`[OTP] ${to} -> ${code} (Resend API key not configured)`);
    return false;
  }

  try {
    const resend = new Resend(apiKey);
    await resend.emails.send({
      from,
      to,
      subject: `${code} — Your Alumni Connect sign-in code`,
      html: `
        <div style="font-family:Inter,sans-serif;max-width:480px;margin:0 auto;padding:32px">
          <h2 style="color:#1A2744;margin:0 0 8px">Sign-in code</h2>
          <p style="color:#5F7194;margin:0 0 24px">Use this code to sign in to Alumni Connect at ${instituteName}.</p>
          <div style="background:#E4EAF4;border-radius:12px;padding:20px;text-align:center;font:800 36px/1 Inter,monospace;letter-spacing:.12em;color:#2D3F6E">${code}</div>
          <p style="color:#5F7194;font-size:13px;margin:24px 0 0">This code expires in 10 minutes. If you didn't request it, ignore this email.</p>
        </div>`,
    });
    return true;
  } catch (err) {
    console.error("Email send failed:", err);
    return false;
  }
}

/** Generate a 6-digit OTP */
export function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}
