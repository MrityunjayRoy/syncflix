import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const buttonVariants = cva(
  "m3-state-layer m3-ease-emphasized group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding whitespace-nowrap transition-[background-color,color,border-color,border-radius,box-shadow,transform] duration-200 outline-none select-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface active:not-aria-[haspopup]:scale-[0.98] active:not-aria-[haspopup]:rounded-[14px] disabled:pointer-events-none disabled:opacity-40 aria-invalid:border-error aria-invalid:ring-2 aria-invalid:ring-error/30 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-on-primary shadow-elevation-1 hover:shadow-elevation-2",
        filled:
          "bg-primary text-on-primary shadow-elevation-1 hover:shadow-elevation-2",
        tonal:
          "bg-secondary-container text-on-secondary-container hover:shadow-elevation-1",
        elevated:
          "bg-surface-container-low text-primary shadow-elevation-1 hover:shadow-elevation-2",
        outline:
          "border-outline bg-transparent text-primary aria-expanded:bg-secondary-container aria-expanded:text-on-secondary-container",
        outlined:
          "border-outline bg-transparent text-primary aria-expanded:bg-secondary-container aria-expanded:text-on-secondary-container",
        secondary:
          "bg-secondary-container text-on-secondary-container hover:shadow-elevation-1 aria-expanded:bg-secondary-container aria-expanded:text-on-secondary-container",
        ghost:
          "bg-transparent text-on-surface-variant hover:text-on-surface aria-expanded:bg-secondary-container aria-expanded:text-on-secondary-container",
        text:
          "bg-transparent text-primary",
        destructive:
          "bg-error-container text-on-error-container hover:shadow-elevation-1 focus-visible:ring-error",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-10 gap-2 px-5 m3-label-large has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        xs: "h-7 gap-1 px-3 m3-label-medium [&_svg:not([class*='size-'])]:size-3.5",
        sm: "h-8.5 gap-1.5 px-4 m3-label-medium [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-12 gap-2.5 px-6 m3-label-large [&_svg:not([class*='size-'])]:size-[18px]",
        xl: "h-14 gap-2.5 px-7 m3-label-large [&_svg:not([class*='size-'])]:size-5",
        icon: "size-10 m3-label-large",
        "icon-xs": "size-7 m3-label-medium [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-9 m3-label-medium [&_svg:not([class*='size-'])]:size-4",
        "icon-lg": "size-12 m3-label-large [&_svg:not([class*='size-'])]:size-5",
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
