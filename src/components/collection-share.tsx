import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Copy, ExternalLink, Link2, Share2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import type { CollectionShare, Container } from "@/lib/containers";
import { collectionShareUrl } from "@/lib/sharing";

export function CollectionShareDialog({
  container,
  share,
  onClose,
}: {
  container: Container;
  share: CollectionShare | undefined;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmStop, setConfirmStop] = useState(false);
  const url = share ? collectionShareUrl(share.token) : null;

  async function refresh() {
    await qc.invalidateQueries({ queryKey: ["collection_shares"] });
  }

  async function enable() {
    setBusy(true);
    const { error } = await supabase
      .from("collection_shares")
      .insert({ container_id: container.id });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await refresh();
    toast.success("Share link created");
  }

  async function disable() {
    if (!share) return;
    setBusy(true);
    const { error } = await supabase.from("collection_shares").delete().eq("id", share.id);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await refresh();
    toast.success("Sharing turned off");
    onClose();
  }

  async function copy() {
    if (!url) return;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Collection link copied");
  }

  async function nativeShare() {
    if (!url) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${container.name} — CardPulse`,
          text: `View my ${container.name} card collection`,
          url,
        });
        return;
      } catch (error) {
        if ((error as DOMException).name === "AbortError") return;
      }
    }
    await copy();
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="w-[calc(100%-2rem)] max-w-[420px] rounded-[14px] border-border bg-surface p-5">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-6">
            <Share2 className="size-5 text-primary" /> Share {container.name}
          </DialogTitle>
          <DialogDescription className="text-left leading-relaxed">
            Anyone with the link can view card photos, details and estimated values. Purchase
            prices, notes and certificate numbers stay private.
          </DialogDescription>
        </DialogHeader>
        {url ? (
          <div className="space-y-4">
            <label className="block">
              <span className="label-mono">Read-only collection link</span>
              <span className="mt-2 flex items-center gap-2 rounded-[10px] border border-border bg-background p-2">
                <Link2 className="size-4 shrink-0 text-primary" />
                <input
                  aria-label="Collection share link"
                  readOnly
                  value={url}
                  onFocus={(event) => event.target.select()}
                  className="min-w-0 flex-1 bg-transparent font-mono text-[11px] outline-none"
                />
              </span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={copy}>
                {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy link"}
              </Button>
              <Button variant="secondary" onClick={nativeShare}>
                <Share2 /> Share
              </Button>
            </div>
            <Button asChild variant="outline" className="w-full">
              <a href={url} target="_blank" rel="noreferrer">
                <ExternalLink /> Open public page
              </a>
            </Button>
            <div className="border-t border-border pt-4">
              {confirmStop ? (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    This link will stop working immediately. Enabling sharing later creates a new
                    link.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="secondary" onClick={() => setConfirmStop(false)}>
                      Keep link
                    </Button>
                    <Button variant="destructive" disabled={busy} onClick={disable}>
                      {busy ? "Turning off…" : "Yes, turn off"}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  variant="ghost"
                  className="w-full text-destructive"
                  onClick={() => setConfirmStop(true)}
                >
                  <Trash2 /> Turn off sharing
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              The public page updates as you add or remove cards. You can turn it off anytime.
            </p>
            <Button className="w-full" disabled={busy} onClick={enable}>
              <Link2 /> {busy ? "Creating link…" : "Create share link"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
