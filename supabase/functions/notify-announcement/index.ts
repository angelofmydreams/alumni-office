// Emails a newly posted announcement to the registered address of every verified alumnus it is for.
// Secrets: GMAIL_USER, GMAIL_APP_PASSWORD. Database access runs as the caller, so the access rules apply.
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const BATCH = 90; // Gmail accepts at most 100 recipients per message.

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { data: { user } } = await db.auth.getUser();
    if (!user) return reply({ error: "Please sign in again." }, 401);
    const { data: staff } = await db.from("profiles").select("id").eq("id", user.id).maybeSingle();
    if (!staff) return reply({ error: "Only the Alumni Office and coordinators can send this." }, 403);

    const { id } = await req.json();
    const { data: post } = await db.from("announcements").select("*").eq("id", id).maybeSingle();
    // Only the author, right after posting, so the same notice cannot be sent again later.
    if (!post || post.created_by !== user.id || Date.now() - Date.parse(post.created_at) > 10 * 60 * 1000) {
      return reply({ error: "This announcement can no longer be emailed." }, 400);
    }

    const emails: string[] = [];
    for (let from = 0; ; from += 1000) {
      let query = db.from("alumni").select("email").eq("status", "approved").order("user_id").range(from, from + 999);
      if (post.delivery_unit) query = query.eq("delivery_unit", post.delivery_unit);
      const { data, error } = await query;
      if (error) throw error;
      emails.push(...data.map((row) => row.email).filter(Boolean));
      if (data.length < 1000) break;
    }

    const sender = Deno.env.get("GMAIL_USER")!;
    const mail = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: sender, pass: Deno.env.get("GMAIL_APP_PASSWORD")!.replace(/\s/g, "") },
    });
    const files = post.attachments?.length ? "\n\nThis announcement has attachments. Sign in to your alumni account to view them." : "";
    let sent = 0;
    for (let i = 0; i < emails.length; i += BATCH) {
      const group = emails.slice(i, i + BATCH);
      try {
        await mail.sendMail({
          from: { name: "UCN Alumni Affairs", address: sender },
          to: sender,
          bcc: group, // keeps addresses hidden from one another
          subject: `UCN Alumni Announcement: ${post.title}`.replace(/[\r\n]+/g, " "),
          text: `${post.title}\n\n${post.body}${files}\n\nPosted by ${post.author_name}, UCN Alumni Affairs\nhttps://ucn-alumniaffairsoffice.vercel.app`,
        });
        sent += group.length;
      } catch (error) {
        console.error(error);
        return reply({ error: `Emailed ${sent} of ${emails.length} alumni before the mail service stopped.` }, 502);
      }
    }
    return reply({ sent });
  } catch (error) {
    console.error(error);
    return reply({ error: "The email notice could not be sent." }, 500);
  }
});
