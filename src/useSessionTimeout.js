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

    const reset = () => {
      if (expired) return;
      deadline = Date.now() + timeoutMs;
      if (timer) clearTimeout(timer);
      timer = setTimeout(expire, timeoutMs);
    };

    const checkDeadline = () => {
      if (document.visibilityState !== "visible" || expired) return;
      const remaining = deadline - Date.now();
      if (remaining <= 0) expire();
      else {
        if (timer) clearTimeout(timer);
        timer = setTimeout(expire, remaining);
      }
    };

    const events = ["mousedown","mousemove","keydown","touchstart","scroll","click"];
    events.forEach(e => window.addEventListener(e, reset, { passive: true }));
    document.addEventListener("visibilitychange", checkDeadline);
    reset();

    return () => {
      if (timer) clearTimeout(timer);
      events.forEach(e => window.removeEventListener(e, reset));
      document.removeEventListener("visibilitychange", checkDeadline);
    };
  }, [enabled, minutes]);
}
