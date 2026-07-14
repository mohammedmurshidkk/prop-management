"use client";

import * as React from "react";
import { AlertTriangle, HelpCircle, Info, Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ConfirmVariant = "destructive" | "warning" | "info";

const VARIANT_CONFIG: Record<
  ConfirmVariant,
  { icon: React.ComponentType<{ className?: string }>; iconClass: string; actionClass: string }
> = {
  destructive: {
    icon: AlertTriangle,
    iconClass: "bg-destructive/10 text-destructive",
    actionClass: buttonVariants({ variant: "destructive" }),
  },
  warning: {
    icon: HelpCircle,
    iconClass: "bg-warning/15 text-warning",
    actionClass: cn(buttonVariants(), "bg-warning text-warning-foreground hover:bg-warning/90"),
  },
  info: {
    icon: Info,
    iconClass: "bg-accent text-accent-foreground",
    actionClass: buttonVariants(),
  },
};

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  variant?: ConfirmVariant;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  variant = "info",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  loading = false,
  onConfirm,
}: ConfirmDialogProps) {
  const { icon: Icon, iconClass, actionClass } = VARIANT_CONFIG[variant];

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className={cn("mb-2 flex size-10 items-center justify-center rounded-full", iconClass)}>
            <Icon className="size-5" />
          </div>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            className={actionClass}
            disabled={loading}
            onClick={async (e) => {
              e.preventDefault();
              await onConfirm();
            }}
          >
            {loading && <Loader2 className="size-4 animate-spin" />}
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Imperative helper: `const confirm = useConfirm(); await confirm({...})` avoids per-page dialog-open state. */
export function useConfirm() {
  const [state, setState] = React.useState<
    (Omit<ConfirmDialogProps, "open" | "onOpenChange" | "onConfirm"> & { resolve: (v: boolean) => void }) | null
  >(null);
  const [loading, setLoading] = React.useState(false);

  const confirm = React.useCallback(
    (opts: Omit<ConfirmDialogProps, "open" | "onOpenChange" | "onConfirm" | "loading">) => {
      return new Promise<boolean>((resolve) => {
        setState({ ...opts, resolve });
      });
    },
    [],
  );

  const dialog = state ? (
    <ConfirmDialog
      open
      onOpenChange={(open) => {
        if (!open) {
          state.resolve(false);
          setState(null);
        }
      }}
      title={state.title}
      description={state.description}
      variant={state.variant}
      confirmLabel={state.confirmLabel}
      cancelLabel={state.cancelLabel}
      loading={loading}
      onConfirm={async () => {
        setLoading(true);
        state.resolve(true);
        setLoading(false);
        setState(null);
      }}
    />
  ) : null;

  return { confirm, dialog };
}
