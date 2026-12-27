"use client";

import * as React from "react";
import { Check, Palette, Settings, Waves, X } from "lucide-react";
import {
  setWavePreference,
  useM3Theme,
} from "@/components/theme/theme-provider";
import { ThemeControlsInline } from "@/components/theme/theme-dialog";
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

type SettingsSectionId = "appearance";

interface SettingsSection {
  id: SettingsSectionId;
  label: string;
  description: string;
  icon: typeof Palette;
}

const SETTINGS_SECTIONS: SettingsSection[] = [
  {
    id: "appearance",
    label: "Appearance",
    description: "Theme, color palette, and motion",
    icon: Palette,
  },
];

function M3SwitchVisual({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex h-8 w-13 shrink-0 items-center rounded-full border-2 transition-colors duration-200",
        checked
          ? "border-primary bg-primary"
          : "border-outline bg-surface-container-highest"
      )}
    >
      <span
        className={cn(
          "flex items-center justify-center rounded-full transition-all duration-200 m3-ease-emphasized",
          checked
            ? "h-6 w-6 translate-x-[22px] bg-on-primary text-primary"
            : "h-4 w-4 translate-x-1 bg-outline text-surface-container-highest"
        )}
      >
        {checked ? (
          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
        ) : (
          <X className="h-2.5 w-2.5 stroke-[2.5]" />
        )}
      </span>
    </span>
  );
}

export function AppearanceSettingsInline() {
  const { waveEnabled = true, setWaveEnabled } = useM3Theme();

  const handleToggleWave = () => {
    const next = !waveEnabled;
    if (typeof setWaveEnabled === "function") {
      setWaveEnabled(next);
    } else {
      setWavePreference(next);
    }
  };

  return (
    <div className="space-y-5">
      <ThemeControlsInline />

      <div className="space-y-2 border-t border-outline-variant pt-4">
        <p className="m3-label-medium text-on-surface-variant">Motion</p>
        <div className="rounded-lg border border-outline bg-surface-container overflow-hidden">
          <button
            type="button"
            role="switch"
            aria-checked={waveEnabled}
            aria-label="Wavy Progress and Sliders"
            onClick={handleToggleWave}
            className="m3-state-layer flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary-container text-on-secondary-container">
                <Waves className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="m3-title-small text-on-surface">
                  Wavy Progress &amp; Sliders
                </p>
                <p className="m3-body-small text-on-surface-variant">
                  Animate loading bars and player sliders with M3 wave motion
                </p>
              </div>
            </div>
            <M3SwitchVisual checked={waveEnabled} />
          </button>
          <div className="border-t border-outline-variant/60 bg-surface-container-low px-3.5 py-2.5">
            <div className="m3-linear-progress" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function SettingsDialog() {
  const [open, setOpen] = React.useState(false);
  const [activeSection, setActiveSection] =
    React.useState<SettingsSectionId>("appearance");

  const currentSection =
    SETTINGS_SECTIONS.find((s) => s.id === activeSection) ??
    SETTINGS_SECTIONS[0];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-full border border-outline bg-surface-container-highest text-on-surface-variant hover:text-on-surface"
            aria-label="Settings"
            title="Settings"
          />
        }
      >
        <Settings className="h-4 w-4" />
      </DialogTrigger>

      <DialogContent className="max-h-[85vh] overflow-hidden rounded-3xl p-0 sm:max-w-2xl">
        <DialogHeader className="border-b border-outline-variant px-6 pt-6 pb-4">
          <DialogTitle className="m3-headline-small flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-container text-on-primary-container">
              <Settings className="h-4 w-4" />
            </span>
            Settings
          </DialogTitle>
          <DialogDescription className="m3-body-medium">
            Personalize your Syncflix experience.
          </DialogDescription>
        </DialogHeader>

        <div className="grid max-h-[calc(85vh-6.5rem)] sm:grid-cols-[200px_1fr]">
          {/* Extensible Category Rail */}
          <nav
            aria-label="Settings categories"
            className="flex gap-1 border-b border-outline-variant bg-surface-container-low p-3 sm:flex-col sm:border-r sm:border-b-0"
          >
            {SETTINGS_SECTIONS.map((section) => {
              const Icon = section.icon;
              const isActive = section.id === activeSection;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => setActiveSection(section.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "m3-state-layer m3-label-large flex items-center gap-2.5 rounded-full px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    isActive
                      ? "bg-secondary-container text-on-secondary-container"
                      : "text-on-surface-variant hover:text-on-surface"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{section.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Section Content */}
          <div className="overflow-y-auto p-6">
            <div className="mb-4">
              <h3 className="m3-title-medium text-on-surface">
                {currentSection.label}
              </h3>
              <p className="m3-body-small text-on-surface-variant">
                {currentSection.description}
              </p>
            </div>

            {activeSection === "appearance" && <AppearanceSettingsInline />}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
