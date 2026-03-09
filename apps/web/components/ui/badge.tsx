import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors",
  {
    variants: {
      variant: {
        default: "border-foreground/22 bg-foreground/9 text-foreground",
        secondary:
          "border-secondary-foreground/18 bg-secondary/75 text-secondary-foreground",
        outline: "border-foreground/18 bg-background/65 text-foreground",
        success: "border-emerald-400/50 bg-emerald-500/14 text-emerald-900",
        warning: "border-amber-400/50 bg-amber-500/16 text-amber-900",
        danger: "border-rose-400/50 bg-rose-500/14 text-rose-900",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
