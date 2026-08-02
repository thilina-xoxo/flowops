import { cache } from "react";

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
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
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
