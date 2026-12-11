import { NextResponse } from "next/server";
import { Resend } from "resend";

interface NotifyPayload {
  recipients: { email: string; displayName: string }[];
  subject: string;
  headline: string;
  message: string;
  songId?: string;
  actorName: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as NotifyPayload;
    const apiKey = process.env.RESEND_API_KEY;
    const fromEmail =
      process.env.RESEND_FROM_EMAIL || "#Hashtag SongLab <onboarding@resend.dev>";
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    if (!apiKey || apiKey.includes("re_dein_api_key")) {
      return NextResponse.json({
        sent: false,
        mode: "demo",
        info: "RESEND_API_KEY ist nicht gesetzt – Benachrichtigung wurde nur im Log protokolliert.",
      });
    }

    if (!body.recipients?.length) {
      return NextResponse.json({ sent: false, info: "Keine Empfänger." });
    }

    const resend = new Resend(apiKey);
    const songLink = body.songId ? `${appUrl}/songs/${body.songId}` : appUrl;

    const html = `
      <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #0f172a; color: #f8fafc; border-radius: 16px;">
        <div style="font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase; color: #f59e0b; font-weight: 700;">#Hashtag SongLab</div>
        <h2 style="margin: 12px 0 8px; font-size: 20px; color: #ffffff;">${body.headline}</h2>
        <p style="margin: 0 0 16px; color: #cbd5e1; line-height: 1.6;">
          <strong>${body.actorName}</strong>: ${body.message}
        </p>
        <a href="${songLink}" style="display: inline-block; padding: 10px 18px; background: #f59e0b; color: #0f172a; text-decoration: none; border-radius: 10px; font-weight: 700;">
          Im SongLab ansehen →
        </a>
        <p style="margin-top: 24px; font-size: 12px; color: #64748b;">
          Du erhältst diese Nachricht, weil E-Mail-Benachrichtigungen in deinem #Hashtag SongLab Profil aktiviert sind.
        </p>
      </div>
    `;

    await resend.emails.send({
      from: fromEmail,
      to: body.recipients.map((r) => r.email),
      subject: body.subject,
      html,
    });

    return NextResponse.json({ sent: true, count: body.recipients.length });
  } catch (error) {
    console.error("Notify API error:", error);
    return NextResponse.json(
      { sent: false, error: "Benachrichtigung konnte nicht gesendet werden." },
      { status: 500 }
    );
  }
}
