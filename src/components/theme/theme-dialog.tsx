"use client";

import * as React from "react";
import { Check, Moon, Palette, Sun } from "lucide-react";
import { M3_SEED_PRESETS, type M3ColorMode, type M3SeedId } from "@/lib/theme";
import { useM3Theme } from "@/components/theme/theme-provider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function ColorSwatch({ swatches }: { swatches: [string, string, string] }) {
  return (
    <span
      className="relative grid h-9 w-9 shrink-0 grid-cols-2 grid-rows-2 overflow-hidden rounded-full ring-1 ring-outline"
      aria-hidden="true"
    >
      <span className="col-span-2" style={{ backgroundColor: swatches[0] }} />
      <span style={{ backgroundColor: swatches[1] }} />
      <span style={{ backgroundColor: swatches[2] }} />
    </span>
  );
}

export function ThemeControlsInline() {
  const { seed, mode, setSeed, setMode } = useM3Theme();

  return (
    <div className="space-y-4">
      {/* Dark / Light M3 Segmented Button */}
      <div className="space-y-2">
        <p className="m3-label-medium text-on-surface-variant">Appearance</p>
        <div
          role="group"
          aria-label="Color mode"
          className="grid grid-cols-2 overflow-hidden rounded-full border border-outline"
        >
          {(
            [
              { value: "dark", label: "Dark", icon: Moon },
              { value: "light", label: "Light", icon: Sun },
            ] as Array<{ value: M3ColorMode; label: string; icon: typeof Moon }>
          ).map((opt, idx) => {
            const Icon = opt.icon;
            const active = mode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setMode(opt.value)}
                aria-pressed={active}
                className={cn(
                  "m3-state-layer m3-label-large flex h-10 items-center justify-center gap-2 px-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary",
                  idx > 0 && "border-l border-outline",
                  active
                    ? "bg-secondary-container text-on-secondary-container"
                    : "bg-transparent text-on-surface"
                )}
              >
                {active ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Icon className="h-4 w-4" />
                )}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Material You Seed Palette Grid */}
      <div className="space-y-2">
        <p className="m3-label-medium text-on-surface-variant">
          Dynamic Color Palette
        </p>
        <div className="grid grid-cols-1 gap-2">
          {M3_SEED_PRESETS.map((preset) => {
            const active = seed === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSeed(preset.id as M3SeedId)}
                aria-pressed={active}
                className={cn(
                  "m3-state-layer flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  active
                    ? "border-primary bg-secondary-container text-on-secondary-container"
                    : "border-outline bg-surface-container text-on-surface"
                )}
              >
                <ColorSwatch swatches={preset.swatches} />
                <div className="min-w-0 flex-1">
                  <p className="m3-title-small">{preset.name}</p>
                  <p
                    className={cn(
                      "m3-body-small",
                      active
                        ? "text-on-secondary-container"
                        : "text-on-surface-variant"
                    )}
                  >
                    {preset.description}
                  </p>
                </div>
                {active && (
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function ThemeDialog({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = React.useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size={compact ? "icon-sm" : "icon-sm"}
            className="rounded-full border border-outline bg-surface-container-highest text-on-surface-variant hover:text-on-surface"
            aria-label="Material You Theme"
            title="Theme & Colors"
          />
        }
      >
        <Palette className="h-4 w-4" />
      </DialogTrigger>
      <DialogContent className="rounded-3xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="m3-headline-small flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-container text-on-primary-container">
              <Palette className="h-4 w-4" />
            </span>
            Material You Theme
          </DialogTitle>
          <DialogDescription className="m3-body-medium">
            Customize surface tone and dynamic color roles across Syncflix.
          </DialogDescription>
        </DialogHeader>

        <div className="pt-1">
          <ThemeControlsInline />
        </div>
      </DialogContent>
    </Dialog>
  );
}
