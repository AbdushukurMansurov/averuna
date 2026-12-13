import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];
export const ROLES: { value: AppRole; label: string; hint: string }[] = [
  { value: "patient", label: "Bemor", hint: "Retseptlarimni ko'rish" },
  { value: "doctor", label: "Shifokor", hint: "Retsept yozish" },
  { value: "pharmacist", label: "Farmatsevt", hint: "Tekshirish va berish" },
];

export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    let sessionChanged = false;
    const { data } = supabase.auth.onAuthStateChange((_e, session) => {
      sessionChanged = true;
      if (!active) return;
      setUser(session?.user ?? null);
      setReady(true);
    });
    supabase.auth.getSession().then(({ data }) => {
      if (!active || sessionChanged) return;
      setUser(data.session?.user ?? null);
      setReady(true);
    }).catch(() => { if (active) setReady(true); });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);
  return { user, ready };
}

export function useRole(userId: string | undefined) {
  return useQuery({
    queryKey: ["role", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId!);
      if (error) throw error;
      const roles = (data ?? []).map((r) => r.role);
      return (["admin", "doctor", "pharmacist", "patient"] as AppRole[]).find((r) => roles.includes(r)) ?? null;
    },
  });
}

export function isExpired(expiresAt: string) {
  return new Date(expiresAt).getTime() < Date.now();
}
