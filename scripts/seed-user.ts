import { createClient } from "@supabase/supabase-js";

async function main() {
  const email = process.env.SEED_USER_EMAIL;
  const password = process.env.SEED_USER_PASSWORD;

  if (!email || !password) {
    console.error("Set SEED_USER_EMAIL and SEED_USER_PASSWORD in .env.local before running this script.");
    process.exit(1);
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error) {
    console.error("Failed to create user:", error.message);
    process.exit(1);
  }

  console.log(`Created user ${data.user.email} (${data.user.id}).`);
  console.log("Remember to disable public signups in the Supabase dashboard (Authentication → Providers → Email → disable 'Allow new users to sign up').");
}

main();
