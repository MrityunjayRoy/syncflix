"use client";

import * as React from "react";
import { Activity, RefreshCw, Server } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  fetchCoreHealth,
  getCoreBaseUrl,
  setCoreBaseUrl,
} from "@/lib/omss";
import type { HealthResponse } from "@/lib/types";

export function CoreStatusDialog() {
  const [open, setOpen] = React.useState(false);
  const [url, setUrl] = React.useState("");
  const [health, setHealth] = React.useState<HealthResponse | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [checking, setChecking] = React.useState(false);

  const checkHealth = React.useCallback(async () => {
    setChecking(true);
    setError(null);
    try {
      const data = await fetchCoreHealth();
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(
        err instanceof Error ? err.message : "Unable to reach CinePro Core"
      );
    } finally {
      setChecking(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setUrl(getCoreBaseUrl());
      checkHealth();
    });
    return () => {
      active = false;
    };
  }, [checkHealth]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setCoreBaseUrl(url);
    setUrl(getCoreBaseUrl());
    checkHealth();
  };

  const isOnline = health?.status === "operational";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-mono text-muted-foreground transition-colors hover:border-white/20 hover:text-foreground"
            title="CinePro Core Engine Status"
          />
        }
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            checking
              ? "animate-pulse bg-accent"
              : isOnline
                ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]"
                : "bg-rose-400"
          }`}
        />
        <span className="hidden sm:inline">
          {checking ? "CORE..." : isOnline ? "CORE ONLINE" : "CORE OFFLINE"}
        </span>
      </DialogTrigger>

      <DialogContent className="border-white/10 bg-[#0b0b0f]/95 backdrop-blur-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading text-lg tracking-tight">
            <Server className="h-4 w-4 text-accent" />
            CinePro Core (OMSS)
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Connect to your local or remote CinePro Core scraper instance.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.02] p-3.5">
            <div className="flex items-center gap-2.5">
              <Activity
                className={`h-4 w-4 ${
                  isOnline ? "text-emerald-400" : "text-rose-400"
                }`}
              />
              <div>
                <p className="text-sm font-medium text-foreground">
                  {health ? `${health.name} v${health.version}` : "Disconnected"}
                </p>
                <p className="font-mono text-[11px] text-muted-foreground">
                  {error ? error : health ? `Spec: ${health.spec.toUpperCase()}` : "Checking..."}
                </p>
              </div>
            </div>
            <Badge
              variant="outline"
              className={
                isOnline
                  ? "border-emerald-500/30 bg-emerald-500/10 font-mono text-[10px] uppercase text-emerald-300"
                  : "border-rose-500/30 bg-rose-500/10 font-mono text-[10px] uppercase text-rose-300"
              }
            >
              {health?.status ?? "offline"}
            </Badge>
          </div>

          <form onSubmit={handleSave} className="space-y-2.5">
            <label className="block font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              Core Endpoint URL
            </label>
            <div className="flex gap-2">
              <Input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="http://localhost:4000"
                className="border-white/10 bg-white/[0.03] font-mono text-xs"
              />
              <Button type="submit" size="sm" variant="secondary">
                Save
              </Button>
              <Button
                type="button"
                size="icon-sm"
                variant="outline"
                onClick={checkHealth}
                disabled={checking}
                title="Re-check health"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`}
                />
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
