import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-transparent text-sm font-semibold whitespace-nowrap transition-[transform,box-shadow,filter,background-color,color] duration-150 outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-55 aria-invalid:ring-3 aria-invalid:ring-destructive/25 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "neu-accent hover:brightness-110 hover:scale-105 active:translate-y-px active:brightness-95",
        outline:
          "neu-btn text-foreground hover:brightness-[1.02] hover:scale-105 active:shadow-[inset_4px_4px_8px_var(--neu-inset-dark),inset_-4px_-4px_8px_var(--neu-inset-light)] aria-expanded:shadow-[inset_4px_4px_8px_var(--neu-inset-dark),inset_-4px_-4px_8px_var(--neu-inset-light)]",
        secondary:
          "neu-btn bg-accent/20 text-foreground hover:bg-accent/30 hover:scale-105 active:shadow-[inset_4px_4px_8px_var(--neu-inset-dark),inset_-4px_-4px_8px_var(--neu-inset-light)]",
        ghost:
          "bg-transparent text-foreground/75 shadow-none hover:bg-muted hover:text-foreground hover:scale-105 active:bg-muted aria-expanded:bg-muted aria-expanded:text-foreground",
        destructive:
          "bg-destructive text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-2px_0_rgba(0,0,0,0.22),5px_5px_12px_var(--neu-dark-soft),-5px_-5px_12px_var(--neu-light)] hover:brightness-110 hover:scale-105 active:translate-y-px active:shadow-[inset_3px_3px_8px_rgba(0,0,0,0.3),inset_-2px_-2px_6px_rgba(255,255,255,0.15)] focus-visible:ring-destructive/30",
        link: "h-auto border-transparent bg-transparent p-0 text-primary underline-offset-4 shadow-none hover:text-primary/80 hover:underline",
      },
      size: {
        default:
          "h-9 gap-1.5 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        xs: "h-6 gap-1 rounded-lg px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1 rounded-lg px-3 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-10 gap-1.5 px-5 text-base has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        icon: "size-9",
        "icon-xs":
          "size-6 rounded-lg in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-8 rounded-lg in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-11 rounded-2xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
