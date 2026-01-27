"use client"

import * as React from "react"
import { toast as hotToast } from "react-hot-toast"

type ToastOptions = {
  title?: React.ReactNode
  description?: React.ReactNode
  variant?: "default" | "destructive" | "success" | "warning"
  duration?: number
}

function renderContent(opts: ToastOptions) {
  // Only render the body (description) per request — styled at 14px
  if (opts.description) {
    return React.createElement("div", { style: { fontSize: "14px" } }, opts.description)
  }
  return ""
}

function toast({ title, description, variant = "default", duration }: ToastOptions) {
  const content = renderContent({ title, description, variant })
  const baseStyle: React.CSSProperties = {
    background: "hsl(var(--background))",
    color: "hsl(var(--foreground))",
    border: "1px solid hsl(var(--border))",
    borderRadius: "8px",
    padding: "12px",
    boxShadow: "none",
    fontSize: "14px",
  }

  if (variant === "destructive") {
    baseStyle.background = "hsl(var(--destructive))"
    baseStyle.color = "hsl(var(--destructive-foreground))"
    baseStyle.border = "1px solid rgba(0,0,0,0.06)"
  } else if (variant === "success") {
    baseStyle.background = "hsl(var(--success))"
    baseStyle.color = "hsl(var(--success-foreground))"
    baseStyle.border = "1px solid rgba(0,0,0,0.06)"
  } else if (variant === "warning") {
    baseStyle.background = "hsl(var(--warning))"
    baseStyle.color = "hsl(var(--warning-foreground))"
    baseStyle.border = "1px solid rgba(0,0,0,0.06)"
  }

  const id = hotToast(content || "", {
    duration: duration ?? 4000,
    style: baseStyle,
  })

  return {
    id,
    dismiss: () => hotToast.dismiss(id),
    update: (opts: ToastOptions) =>
      hotToast(renderContent({ ...opts }) || "", {
        id,
        duration: opts.duration ?? duration,
        style:
          opts.variant === "destructive"
            ? { ...baseStyle, background: "hsl(var(--destructive))", color: "hsl(var(--destructive-foreground))" }
            : opts.variant === "success"
            ? { ...baseStyle, background: "hsl(var(--success))", color: "hsl(var(--success-foreground))" }
            : opts.variant === "warning"
            ? { ...baseStyle, background: "hsl(var(--warning))", color: "hsl(var(--warning-foreground))" }
            : baseStyle,
      }),
  }
}

function useToast() {
  // Keep a stable API but delegate to react-hot-toast
  return {
    toast,
    dismiss: (id?: string) => hotToast.dismiss(id),
  }
}

export { useToast, toast }
