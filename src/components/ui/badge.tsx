import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-cyan-soft text-cyan-ink",
        prosecution: "border-transparent bg-rose-soft text-rose-ink",
        defence: "border-transparent bg-emerald-soft text-emerald-ink",
        bench: "border-transparent bg-amber-soft text-amber-ink",
        titanium: "border-transparent bg-slate-100 text-slate-600",
        outline: "border-slate-200 bg-white text-slate-600",
        destructive: "border-transparent bg-rose-soft text-rose-ink",
        lavender: "border-transparent bg-lavender-soft text-lavender-ink",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
