import { createClient } from "jsr:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });
const SITE = "https://ucn-alumniaffairsoffice.vercel.app";
const CONTACT = "alumniaffairs@ucn.edu.ph";
const esc = (value: unknown) => String(value ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

// One letter layout for every message: a plain-text copy and a maroon-and-gold HTML copy.
function letter(greeting: string, intro: string, details: [string, string][], steps: string[], closing: string) {
  const footer = `Alumni Affairs Office\nUniversity of Camarines Norte\n${CONTACT}\n${SITE}`;
  const text = [greeting, intro,
    details.map(([label, value]) => `${label}: ${value}`).join("\n"),
    steps.length ? "What to do next:\n" + steps.map((step, i) => `${i + 1}. ${step}`).join("\n") : "",
    closing, footer].filter(Boolean).join("\n\n");
  const p = (value: string) => `<p style="margin:0 0 14px;white-space:pre-line">${esc(value)}</p>`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#222;max-width:600px;margin:0 auto;border:1px solid #eadfce">
<div style="background:#700b10;color:#fff;padding:18px 24px;border-bottom:5px solid #fbb500"><strong style="font-size:18px">Alumni Affairs Office</strong><br>University of Camarines Norte</div>
<div style="padding:24px">${p(greeting)}${p(intro)}
${details.length ? `<table style="border-collapse:collapse;margin:0 0 14px">${details.map(([label, value]) => `<tr><td style="padding:4px 14px 4px 0;color:#666;vertical-align:top">${esc(label)}</td><td style="padding:4px 0">${esc(value)}</td></tr>`).join("")}</table>` : ""}
${steps.length ? `<p style="margin:0 0 6px"><strong>What to do next</strong></p><ol style="margin:0 0 14px;padding-left:20px">${steps.map((step) => `<li>${esc(step)}</li>`).join("")}</ol>` : ""}
<p style="margin:0 0 18px"><a href="${SITE}" style="background:#700b10;color:#fff;padding:11px 22px;border-radius:8px;text-decoration:none">Open GradPad</a></p>
${p(closing)}</div>
<div style="background:#faf6f1;padding:14px 24px;font-size:13px;color:#555">Alumni Affairs Office, University of Camarines Norte<br>Questions? Email <a href="mailto:${CONTACT}">${CONTACT}</a></div></div>`;
  return { text, html };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const authorization = req.headers.get("Authorization") ?? "";
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: authorization } } });
  const { data: auth } = await db.auth.getUser(authorization.replace("Bearer ", ""));
  if (!auth?.user) return reply({ error: "Sign in again." }, 401);
  const { data: me } = await db.from("profiles").select("id").eq("id", auth.user.id).maybeSingle();
  const { id } = await req.json().catch(() => ({}));
  const { data: a } = await db.from("announcements").select("*").eq("id", id).maybeSingle();
  if (!me || !a || a.created_by !== auth.user.id) return reply({ error: "Not allowed." }, 403);

  const user = Deno.env.get("GMAIL_USER"), pass = Deno.env.get("GMAIL_APP_PASSWORD");
  if (!user || !pass) return reply({ error: "Email is not set up yet." }, 503);

  // The access rules already limit a coordinator to alumni of their own unit.
  const emails: string[] = [];
  for (let from = 0; ; from += 1000) {
    let query = db.from("alumni").select("email").eq("status", "approved").order("user_id").range(from, from + 999);
    if (a.delivery_unit) query = query.eq("delivery_unit", a.delivery_unit);
    const { data, error } = await query;
    if (error) return reply({ error: error.message }, 500);
    emails.push(...data.map((r) => r.email));
    if (data.length < 1000) break;
  }
  if (!emails.length) return reply({ sent: 0 });

  const posted = new Date(a.created_at).toLocaleDateString("en-PH", { dateStyle: "long", timeZone: "Asia/Manila" });
  const message = letter("Good day, dear alumni!",
    `There is a new announcement for you:\n\n${a.title}\n\n${a.body}`,
    [["From", a.author_name], ["For", a.delivery_unit || "All alumni"], ["Date posted", posted]],
    ["Sign in to your alumni account.", "Open the announcement to see any attached photos or files."],
    "You received this because you have a verified alumni account.");

  const mailer = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass: pass.replaceAll(" ", "") } });
  let sent = 0;
  try {
    // Recipients go in Bcc so nobody sees the other addresses.
    for (let i = 0; i < emails.length; i += 50) {
      const group = emails.slice(i, i + 50);
      await mailer.sendMail({ from: { name: "Alumni Affairs Office", address: user }, to: user, bcc: group, subject: `Alumni announcement: ${a.title}`, ...message });
      sent += group.length;
    }
  } catch (error) {
    console.error(error);
    return reply({ error: `The email service stopped after ${sent} of ${emails.length}.` }, 502);
  }
  return reply({ sent });
});
