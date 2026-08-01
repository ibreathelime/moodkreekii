import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "nb-press inline-flex items-center justify-center gap-2 whitespace-nowrap border-4 border-foreground font-display text-xs font-black tracking-[0.06em] uppercase cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground nb-shadow hover:bg-primary/85",
        destructive: "bg-destructive text-destructive-foreground nb-shadow hover:bg-destructive/85",
        outline: "bg-card text-foreground nb-shadow hover:bg-muted",
        secondary: "bg-secondary text-secondary-foreground nb-shadow hover:bg-secondary/80",
        ghost: "border-transparent shadow-none hover:border-foreground hover:bg-muted",
        link: "border-transparent shadow-none text-foreground underline underline-offset-4",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 px-3 text-[11px]",
        lg: "h-12 px-8 text-sm",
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
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
