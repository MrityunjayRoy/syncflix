"use client"

import { Slider as SliderPrimitive } from "@base-ui/react/slider"
import { cn } from "cn"
import { useM3Theme } from "@/components/theme/theme-provider"

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  wavy = false,
  ...props
}: SliderPrimitive.Root.Props & { wavy?: boolean }) {
  const { waveEnabled = true } = useM3Theme()
  const isWavy = wavy && waveEnabled

  const _values = Array.isArray(value)
    ? value
    : Array.isArray(defaultValue)
      ? defaultValue
      : [min, max]

  return (
    <SliderPrimitive.Root
      className={cn("data-horizontal:w-full data-vertical:h-full", className)}
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      thumbAlignment="edge"
      {...props}
    >
      <SliderPrimitive.Control className="group/slider relative flex w-full touch-none items-center py-2 select-none data-disabled:opacity-40 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col data-vertical:py-0 data-vertical:px-2">
        <SliderPrimitive.Track
          data-slot="slider-track"
          className={cn(
            "relative grow overflow-hidden rounded-full select-none transition-[height] duration-150 data-horizontal:w-full data-vertical:h-full data-vertical:w-1.5",
            isWavy
              ? "m3-wavy-track"
              : "bg-surface-container-highest data-horizontal:h-1.5 group-hover/slider:data-horizontal:h-2"
          )}
        >
          <SliderPrimitive.Indicator
            data-slot="slider-range"
            className={cn(
              "select-none data-horizontal:h-full data-vertical:w-full",
              isWavy ? "m3-wavy-indicator" : "rounded-full bg-primary"
            )}
          />
        </SliderPrimitive.Track>
        {Array.from({ length: _values.length }, (_, index) => (
          <SliderPrimitive.Thumb
            data-slot="slider-thumb"
            key={index}
            className="relative block h-5 w-1.5 shrink-0 rounded-full bg-primary shadow-elevation-1 ring-2 ring-surface transition-[transform,width,box-shadow] duration-150 select-none after:absolute after:-inset-2.5 hover:scale-y-110 focus-visible:w-2 focus-visible:ring-4 focus-visible:ring-primary/35 focus-visible:outline-hidden active:w-1 active:scale-y-115 disabled:pointer-events-none disabled:opacity-40"
          />
        ))}
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  )
}

export { Slider }
