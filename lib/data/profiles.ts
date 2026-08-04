import { cache } from "react";
import { headers } from "next/headers";

import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AuthenticatedProfile = {
  id: string;
  fullName: string;
  role: string;
  departmentName: string | null;
  email: string;
};

type ProfileRow = {
  id: string;
  full_name: string;
  role: string;
  departments: {
    name: string;
  } | null;
};

export const getAuthenticatedProfile = cache(async (): Promise<AuthenticatedProfile | null> => {
  const supabase = await createSupabaseServerClient();
  const requestHeaders = await headers();
  let user = {
    id: requestHeaders.get("x-flowops-user-id"),
    email: requestHeaders.get("x-flowops-user-email"),
  };

  if (!user.id || !user.email) {
    const authResult = await supabase.auth.getUser();
    user = {
      id: authResult.data.user?.id ?? null,
      email: authResult.data.user?.email ?? null,
    };
  }

  if (!user.id || !user.email) {
    return null;
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, role, departments(name)")
    .eq("id", user.id)
    .maybeSingle<ProfileRow>();

  if (error || !data) {
    return {
      id: user.id,
      fullName: "Profile not configured",
      role: "Unassigned",
      departmentName: null,
      email: user.email,
    };
  }

  return {
    id: data.id,
    fullName: data.full_name,
    role: data.role,
    departmentName: data.departments?.name ?? null,
    email: user.email,
  };
});
