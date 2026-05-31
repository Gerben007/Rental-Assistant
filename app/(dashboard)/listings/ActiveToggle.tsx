"use client";

import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

interface ActiveToggleProps {
  listingId: string;
  active: boolean;
}

export default function ActiveToggle({ listingId, active }: ActiveToggleProps) {
  const [value, setValue] = useState(active);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function toggle(checked: boolean) {
    setLoading(true);
    setValue(checked);
    const supabase = createClient();
    await supabase.from("listings").update({ active: checked }).eq("id", listingId);
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2">
      <Switch checked={value} onCheckedChange={toggle} disabled={loading} />
      <span className={`text-sm ${value ? "text-green-600" : "text-gray-400"}`}>
        {value ? "Active" : "Inactive"}
      </span>
    </div>
  );
}
