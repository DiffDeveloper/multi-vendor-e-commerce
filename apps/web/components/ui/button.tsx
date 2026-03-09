import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-full border text-sm font-semibold tracking-[0.01em] transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "border-primary/25 bg-primary text-primary-foreground shadow-[0_1px_0_hsl(var(--primary-foreground)/0.22)_inset,0_18px_34px_hsl(213_38%_11%/0.35)] hover:-translate-y-0.5 hover:bg-primary/92",
        secondary:
          "border-foreground/12 bg-secondary/70 text-secondary-foreground shadow-[0_12px_28px_hsl(31_22%_35%/0.16)] hover:-translate-y-0.5 hover:border-foreground/24 hover:bg-secondary/95",
        outline:
          "border-foreground/20 bg-background/72 text-foreground hover:-translate-y-0.5 hover:border-foreground/40 hover:bg-background",
        ghost:
          "border-transparent text-muted-foreground hover:bg-foreground/8 hover:text-foreground",
        destructive:
          "border-destructive/55 bg-destructive text-destructive-foreground shadow-[0_16px_30px_hsl(0_55%_35%/0.25)] hover:-translate-y-0.5 hover:bg-destructive/92",
      },
      size: {
        default: "h-11 px-5",
        sm: "h-9 px-4 text-xs",
        lg: "h-12 px-8 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";

export { Button, buttonVariants };
