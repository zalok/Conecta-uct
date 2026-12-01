"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  MdArrowForward,
  MdClose,
  MdEvent,
  MdExpandLess,
  MdExpandMore,
  MdLocationOn,
  MdSchedule,
} from "react-icons/md";
import { toast } from "sonner";
import {
  parseReminderDetails,
  type NotificationReminderItem,
} from "@/lib/notifications";

export function showAcademicNotificationToast(options: {
  reminder: NotificationReminderItem;
  onNavigate?: (url: string) => void;
}) {
  const { reminder, onNavigate } = options;
  return toast.custom(
    (toastId) => (
      <IslandNotificationToast
        toastId={toastId}
        reminder={reminder}
        onNavigate={onNavigate}
      />
    ),
    { duration: 9000 },
  );
}

function IslandNotificationToast({
  toastId,
  reminder,
  onNavigate,
}: {
  toastId: string | number;
  reminder: NotificationReminderItem;
  onNavigate?: (url: string) => void;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const [expanded, setExpanded] = useState(reducedMotion);
  const details = parseReminderDetails(reminder);
  const targetUrl = reminder.url.startsWith("/") ? reminder.url : "/horarios";
  const isAppointment = reminder.eventType === "appointment";
  const actionLabel = isAppointment ? "Ver citas" : "Ver horario";

  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setTimeout(() => setExpanded(true), 240);
    return () => window.clearTimeout(timer);
  }, [reducedMotion]);

  function handleDismiss() {
    toast.dismiss(toastId);
  }

  function handleNavigate() {
    toast.dismiss(toastId);
    onNavigate?.(targetUrl);
  }

  return (
    <motion.div
      role="status"
      aria-live="polite"
      layout={!reducedMotion}
      initial={reducedMotion ? false : { opacity: 0, y: -18, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={
        reducedMotion
          ? { duration: 0 }
          : { type: "spring", stiffness: 420, damping: 30, mass: 0.8 }
      }
      drag={reducedMotion ? false : "y"}
      dragConstraints={{ top: -80, bottom: 0 }}
      dragElastic={0.18}
      onDragEnd={(_, info) => {
        if (info.offset.y < -36) handleDismiss();
      }}
      className="mx-auto w-full max-w-[23rem] overflow-hidden rounded-3xl bg-uct-navy text-white shadow-[0_18px_40px_-12px_rgba(0,35,53,0.55)]"
    >
      <div className="flex items-center gap-2.5 px-3 py-2">
        <div className="grid size-9 shrink-0 place-items-center rounded-full bg-uct-accent text-[#212529]">
          {isAppointment ? (
            <MdEvent aria-hidden="true" className="size-5" />
          ) : (
            <MdSchedule aria-hidden="true" className="size-5" />
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-accent"
        >
          <span className="min-w-0">
            <span className="block truncate font-heading text-sm font-bold tracking-[-0.02em] text-white">
              {details.subject}
            </span>
            <span className="block truncate text-xs text-uct-on-navy-muted tabular-nums">
              {details.leadLabel} · {details.eventTime}
            </span>
          </span>
          {expanded ? (
            <MdExpandLess
              aria-hidden="true"
              className="size-5 shrink-0 text-uct-on-navy-muted"
            />
          ) : (
            <MdExpandMore
              aria-hidden="true"
              className="size-5 shrink-0 text-uct-on-navy-muted"
            />
          )}
        </button>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Cerrar notificación"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-uct-on-navy-muted transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-accent motion-reduce:transition-none"
        >
          <MdClose aria-hidden="true" className="size-5" />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="island-details"
            initial={reducedMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reducedMotion ? undefined : { opacity: 0, height: 0 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
            }
            className="overflow-hidden border-t border-white/10"
          >
            <div className="space-y-3 px-4 pt-2.5 pb-3.5">
              <div className="flex items-start gap-1.5 text-xs text-uct-on-navy-muted">
                <MdLocationOn
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-uct-accent"
                />
                <span className="leading-relaxed wrap-anywhere">{details.location}</span>
              </div>
              <button
                type="button"
                onClick={handleNavigate}
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full bg-uct-accent px-4 text-xs font-bold text-[#212529] transition-colors hover:bg-[#fed02f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
              >
                <span>{actionLabel}</span>
                <MdArrowForward aria-hidden="true" className="size-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
