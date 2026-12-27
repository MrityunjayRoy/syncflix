import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-sm border border-outline bg-surface px-4 py-2 m3-body-large text-on-surface transition-colors outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:m3-label-large file:text-on-surface placeholder:text-on-surface-variant hover:border-on-surface focus-visible:border-2 focus-visible:border-primary disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-40 aria-invalid:border-2 aria-invalid:border-error",
        className
      )}
      {...props}
    />
  )
}

export { Input }
