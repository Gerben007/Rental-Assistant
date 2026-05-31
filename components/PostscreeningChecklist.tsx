"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";
import type { PostscreeningItems } from "@/lib/types";
import { CheckSquare } from "lucide-react";

interface PostscreeningChecklistProps {
  applicantId: string;
  items: PostscreeningItems;
}

export default function PostscreeningChecklist({ applicantId, items: initialItems }: PostscreeningChecklistProps) {
  const [items, setItems] = useState<PostscreeningItems>(initialItems);
  const [saving, setSaving] = useState<string | null>(null);
  const router = useRouter();

  const completedCount = Object.values(items).filter((i) => i.completed).length;
  const totalCount = Object.keys(items).length;

  async function toggle(key: string, checked: boolean) {
    setSaving(key);
    const updated = { ...items, [key]: { ...items[key], completed: checked } };
    setItems(updated);
    const supabase = createClient();
    await supabase
      .from("applicants")
      .update({ postscreening_items: updated })
      .eq("id", applicantId);
    setSaving(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          {completedCount} of {totalCount} items completed
        </p>
        {completedCount === totalCount && totalCount > 0 && (
          <span className="flex items-center gap-1 text-sm text-green-600 font-medium">
            <CheckSquare className="h-4 w-4" />
            All done
          </span>
        )}
      </div>

      <div className="space-y-3">
        {Object.entries(items).map(([key, item]) => (
          <div key={key} className="flex items-center gap-3 p-3 rounded-lg border bg-white">
            <Checkbox
              id={`checklist-${key}`}
              checked={item.completed}
              onCheckedChange={(checked) => toggle(key, !!checked)}
              disabled={saving === key}
            />
            <Label
              htmlFor={`checklist-${key}`}
              className={`flex-1 cursor-pointer ${item.completed ? "line-through text-gray-400" : ""}`}
            >
              {item.label}
              {!item.required && (
                <span className="ml-2 text-xs text-gray-400">(optional)</span>
              )}
            </Label>
            {saving === key && <span className="text-xs text-gray-400">Saving...</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
