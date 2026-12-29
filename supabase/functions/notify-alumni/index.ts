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
  // Queries run as the caller, so the access rules decide which alumni they may see.
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
  const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  const { data: auth } = await db.auth.getUser(token);
  if (!auth?.user) return reply({ error: "Sign in again." }, 401);
  const { data: me } = await db.from("profiles").select("id").eq("id", auth.user.id).maybeSingle();
  if (!me) return reply({ error: "Staff only." }, 403);
  const { id } = await req.json().catch(() => ({}));
  const { data: a } = await db.from("alumni").select("email, first_name, last_name, delivery_unit, program, graduation_year, status, remarks").eq("user_id", id).maybeSingle();
  if (!a || a.status === "pending") return reply({ error: "Nothing to send." }, 400);

  const user = Deno.env.get("GMAIL_USER"), pass = Deno.env.get("GMAIL_APP_PASSWORD");
  if (!user || !pass) return reply({ error: "Email is not set up yet." }, 503);
  const approved = a.status === "approved";
  const details: [string, string][] = [
    ["Name", `${a.first_name} ${a.last_name}`],
    ["College", a.delivery_unit],
    ["Program", a.program],
    ["Year graduated", String(a.graduation_year)],
    ["Registration status", approved ? "Approved" : "Not approved"],
  ];
  if (a.remarks) details.push(["Remarks", a.remarks]);
  const message = approved
    ? letter(`Good day, ${a.first_name}!`,
      "We are glad to inform you that your alumni account registration has been approved. You are now a verified member in the GradPad alumni database.",
      details,
      ["Sign in using the email address and password you registered with.",
        "Submit your employability report, and update it whenever your work or study status changes.",
        "Check your address and keep it current.",
        "Read the announcements from the office and your college."],
      "Thank you for staying connected with your alma mater.")
    : letter(`Good day, ${a.first_name}.`,
      "Thank you for registering. We reviewed your alumni account request and could not approve it yet. Please see the remarks below.",
      details,
      ["Sign in using the email address and password you registered with.",
        "Read the remarks and correct the information or attach the needed proof of graduation.",
        "Resubmit your request. It will be reviewed again."],
      "If you have questions about the remarks, reply to this email or contact the office.");
  try {
    const mailer = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass: pass.replaceAll(" ", "") } });
    await mailer.sendMail({ from: { name: "Alumni Affairs Office", address: user }, to: a.email, subject: approved ? "Your alumni account is approved" : "Your alumni registration needs changes", ...message });
    return reply({ ok: true });
  } catch (error) {
    console.error(error);
    return reply({ error: "The email service refused the message." }, 502);
  }
});
