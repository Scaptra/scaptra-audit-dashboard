import { createClient } from "@supabase/supabase-js";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

type SearchParams = {
  submission_id?: string | string[];
  report_id?: string | string[];
};

function isUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}

export default async function LegacyAuditPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;

  const identifier =
    params.submission_id || params.report_id;

  if (!identifier) {
    redirect("/audit/new");
  }

  if (!isUuid(identifier)) {
    notFound();
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Supabase server configuration is missing.");
  }

  const supabase = createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  if (params.submission_id) {
    const { data, error } = await supabase
      .from("audit_reports")
      .select("id")
      .eq("submission_id", identifier)
      .order("created_at", {
        ascending: false,
        nullsFirst: false,
      })
      .order("id", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error("Unable to resolve audit report.");
    }

    if (!data) {
      notFound();
    }

    redirect(`/audit/${data.id}`);
  }

  const { data, error } = await supabase
    .from("audit_reports")
    .select("id")
    .eq("id", identifier)
    .maybeSingle();

  if (error) {
    throw new Error("Unable to resolve audit report.");
  }

  if (!data) {
    notFound();
  }

  redirect(`/audit/${data.id}`);
}