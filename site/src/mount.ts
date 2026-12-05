import { BrowserHost } from "effect/ui/html"
import { Effect, Fiber, Layer } from "effect"

/** Mounts an Effect UI component into `el`. Returns a function that unmounts it. */
export const mountComponent = (component: any, props: unknown, el: HTMLElement): (() => void) => {
  const fiber = Effect.runFork(Layer.launch(BrowserHost.mount(component, props as any, el) as Layer.Layer<never>))
  return () => {
    Effect.runFork(Fiber.interrupt(fiber))
    el.replaceChildren()
  }
}
