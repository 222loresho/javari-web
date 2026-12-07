import { useEffect, useRef } from "react";

export default function useSessionTimeout(onTimeout, minutes = 30, enabled = true) {
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  useEffect(() => {
    if (!enabled) return undefined;

    const timeoutMs = minutes * 60 * 1000;
    let timer = null;
    let deadline = 0;
    let expired = false;

    const expire = () => {
      if (expired) return;
      expired = true;
      if (timer) clearTimeout(timer);
      onTimeoutRef.current();
    };

    const scheduleDeadline = () => {
      if (timer) clearTimeout(timer);
      const remaining = deadline - Date.now();
      if (remaining <= 0) expire();
      else timer = setTimeout(checkDeadline, remaining);
    };

    const reset = () => {
      if (expired) return;
      if (document.visibilityState !== "visible") return;
      deadline = Date.now() + timeoutMs;
      scheduleDeadline();
    };

    const checkDeadline = () => {
      if (expired || deadline === 0) return;
      if (Date.now() >= deadline) expire();
      else if (document.visibilityState === "visible") scheduleDeadline();
    };

    const events = ["pointerdown", "pointermove", "keydown", "touchstart", "wheel", "click"];
    events.forEach(e => window.addEventListener(e, reset, { passive: true }));
    document.addEventListener("visibilitychange", checkDeadline);
    window.addEventListener("focus", checkDeadline);
    window.addEventListener("pageshow", checkDeadline);
    reset();

    return () => {
      if (timer) clearTimeout(timer);
      events.forEach(e => window.removeEventListener(e, reset));
      document.removeEventListener("visibilitychange", checkDeadline);
      window.removeEventListener("focus", checkDeadline);
      window.removeEventListener("pageshow", checkDeadline);
    };
  }, [enabled, minutes]);
}
