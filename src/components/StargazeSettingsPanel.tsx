import { useEffect, useRef } from "react";
import ConstellationPicker from "@/components/ConstellationPicker";
import ShelfMultiSelect from "@/components/ShelfMultiSelect";
import type { StargazeSettings } from "@/lib/stargazeSettings";

type StargazeSettingsPanelProps = {
  open: boolean;
  onClose: () => void;
  settings: StargazeSettings;
  onChange: (settings: StargazeSettings) => void;
  onRefresh: () => void;
  refreshing: boolean;
  availableShelves: string[];
};

export default function StargazeSettingsPanel({
  open,
  onClose,
  settings,
  onChange,
  onRefresh,
  refreshing,
  availableShelves,
}: StargazeSettingsPanelProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="fixed inset-0 m-auto mb-4 max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-xl border border-border bg-card p-5 text-foreground backdrop:bg-black/60 sm:mb-auto"
      aria-labelledby="stargaze-settings-heading"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 id="stargaze-settings-heading" className="text-lg font-semibold">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-muted hover:text-foreground"
          >
            Close
          </button>
        </div>

        <div className="space-y-4 text-sm">
          <div>
            <span className="mb-2 block font-medium">Taste shelves</span>
            <ShelfMultiSelect
              shelves={availableShelves}
              selected={settings.tasteShelves}
              onChange={(tasteShelves) =>
                onChange({ ...settings, tasteShelves })
              }
            />
            <span className="mt-2 block text-xs text-muted">
              Shelves used to learn your taste. Tap to toggle.
            </span>
          </div>

          <div>
            <span className="mb-2 block font-medium">Preferred genres</span>
            <ConstellationPicker
              selected={settings.manualConstellations}
              onChange={(slugs) =>
                onChange({ ...settings, manualConstellations: slugs })
              }
            />
            <span className="mt-2 block text-xs text-muted">
              Helpful when you have few books on taste shelves.
            </span>
          </div>

          {settings.dismissedBookIds.length > 0 && (
            <p className="text-xs text-muted">
              {settings.dismissedBookIds.length} hidden suggestion
              {settings.dismissedBookIds.length !== 1 ? "s" : ""}
              <button
                type="button"
                onClick={() =>
                  onChange({ ...settings, dismissedBookIds: [] })
                }
                className="ml-2 text-accent underline-offset-2 hover:underline"
              >
                Clear all
              </button>
            </p>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="w-full rounded-xl border border-border bg-background px-4 py-2.5 font-medium transition-colors hover:border-accent disabled:opacity-50"
          >
            {refreshing ? "Refreshing…" : "Refresh recommendations"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
