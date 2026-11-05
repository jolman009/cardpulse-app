import { useState } from "react";
import { createPortal } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { CONTAINER_TYPES, addCardsToContainer, containerIcon, containersQuery, type ContainerType } from "@/lib/containers";

/** Bottom sheet: create binders/boxes and, when cardIds are given, add those cards to one. */
export function ContainerPicker({ cardIds, onClose, onDone }: { cardIds?: string[] | undefined; onClose: () => void; onDone?: () => void }) {
  const qc = useQueryClient();
  const { data: containers = [] } = useQuery(containersQuery);
  const [name, setName] = useState("");
  const [type, setType] = useState<ContainerType>("binder");
  const [busy, setBusy] = useState(false);
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["containers"] }), qc.invalidateQueries({ queryKey: ["card_containers"] })]);

  async function create() {
    if (!name.trim()) return;
    setBusy(true);
    const { error } = await supabase.from("containers").insert({ name: name.trim(), type });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setName("");
    await refresh();
  }
  async function pick(id: string, label: string) {
    if (!cardIds?.length) return;
    setBusy(true);
    try {
      await addCardsToContainer(id, cardIds);
      await refresh();
      toast.success(`Added ${cardIds.length} card${cardIds.length === 1 ? "" : "s"} to ${label}`);
      onDone?.();
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function remove(id: string) {
    if (!confirm("Delete this binder/box? Cards stay in your vault.")) return;
    const { error } = await supabase.from("containers").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    await refresh();
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/80" onClick={onClose}>
      <div role="dialog" aria-label="Binders and boxes" className="w-full max-w-md rounded-t-[16px] border border-border bg-surface p-4" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-wider">
            {cardIds?.length ? `Add ${cardIds.length} card${cardIds.length === 1 ? "" : "s"} to…` : "Binders & boxes"}
          </h2>
          <button aria-label="Close" onClick={onClose}><X className="size-4" /></button>
        </div>
        <div className="max-h-[45vh] space-y-2 overflow-y-auto">
          {containers.length === 0 && <p className="py-4 text-center font-mono text-xs text-muted-foreground">No binders or boxes yet — create one below.</p>}
          {containers.map((c) => {
            const Icon = containerIcon(c.type);
            return (
              <div key={c.id} className="flex items-center gap-2">
                <button
                  disabled={busy || !cardIds?.length}
                  onClick={() => pick(c.id, c.name)}
                  className="flex h-11 flex-1 items-center gap-3 rounded-[10px] border border-border px-3 text-left text-sm enabled:hover:border-primary"
                >
                  <Icon className="size-4 text-primary" /> <span className="truncate">{c.name}</span>
                </button>
                <Button variant="secondary" size="icon" aria-label={`Delete ${c.name}`} onClick={() => remove(c.id)}><Trash2 /></Button>
              </div>
            );
          })}
        </div>
        <div className="mt-4 space-y-2 border-t border-border pt-4">
          <div className="grid grid-cols-4 gap-2">
            {CONTAINER_TYPES.map(({ type: t, label, icon: Icon }) => (
              <button
                key={t}
                onClick={() => setType(t)}
                aria-pressed={type === t}
                className={`flex flex-col items-center gap-1 rounded-[10px] border py-2 font-mono text-[10px] uppercase ${type === t ? "border-primary text-primary" : "border-border text-muted-foreground"}`}
              >
                <Icon className="size-4" /> {label}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && create()}
              placeholder="e.g. Rookies, Mariners box"
              className="h-11 flex-1 rounded-[10px] border border-border bg-background px-3 text-sm outline-none focus:border-primary"
            />
            <Button onClick={create} disabled={busy || !name.trim()}><Plus /> Create</Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
