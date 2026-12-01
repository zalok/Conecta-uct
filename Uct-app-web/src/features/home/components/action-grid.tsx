"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "cn";
import Link from "next/link";
import { useLayoutEffect, useRef, useState, type Touch, type TouchEvent } from "react";
import { MdGridView, MdLanguage, MdOpenInNew } from "react-icons/md";
import { shortcutGroups, type Shortcut } from "../shortcuts";

type ShortcutTab = (typeof shortcutGroups)[number]["id"];

const focusClass = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary";
const slideTransition = "duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

function ShortcutGrid({ items, portals }: { items: readonly Shortcut[]; portals: boolean }) {
  return (
    <ul role="list" className={cn("grid grid-cols-2 gap-2.5", portals ? "@lg:grid-cols-3" : "@lg:grid-cols-4")}>
      {items.map(({ title, subtitle, href, icon: Icon }, index) => {
        const featured = portals && index === 0;
        const cardClass = cn(
          "relative flex h-full gap-2 rounded-xl border border-uct-border p-3.5 text-uct-base-text transition-colors duration-150 hover:border-uct-primary/60 active:bg-uct-primary-light motion-reduce:transition-none",
          focusClass,
          portals ? "items-start" : "items-center justify-center text-center",
          featured ? "min-h-20 @lg:min-h-24 items-center gap-3.5 bg-uct-primary-light" : "min-h-24 flex-col bg-uct-card",
        );
        const content = (
          <>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-uct-primary/10 dark:bg-uct-primary/20">
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <span className="min-w-0">
              <span className={cn("block text-xs leading-snug font-semibold", featured && "text-sm")}>{title}</span>
              <span className="mt-0.5 block text-xs leading-snug text-uct-text-secondary">{subtitle}</span>
            </span>
          </>
        );

        return (
          <li key={href} className={cn("min-w-0", featured && "col-span-2")}>
            {portals ? (
              <a href={href} target="_blank" rel="noopener noreferrer" className={cardClass}>
                {content}
                <MdOpenInNew aria-hidden="true" className="absolute top-2.5 right-2.5 size-3.5 text-uct-text-secondary" />
                <span className="sr-only"> (abre en otra pestaña)</span>
              </a>
            ) : (
              <Link href={href} className={cardClass}>{content}</Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function ActionGrid() {
  const [activeTab, setActiveTab] = useState<ShortcutTab>("frecuentes");
  const viewportRef = useRef<HTMLDivElement>(null);
  const activePanelRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<Touch>(null);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const panel = activePanelRef.current;
    if (!viewport || !panel || typeof ResizeObserver === "undefined") return;

    const updateHeight = () => {
      viewport.style.height = `${panel.offsetHeight}px`;
    };

    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [activeTab]);

  function handleSwipe(event: TouchEvent<HTMLDivElement>) {
    const start = touchStart.current;
    touchStart.current = null;
    const end = event.changedTouches[0];
    if (!start || !end || start.identifier !== end.identifier) return;

    const x = end.clientX - start.clientX;
    const y = end.clientY - start.clientY;
    if (Math.abs(x) < 48 || Math.abs(x) < 1.4 * Math.abs(y)) return;

    // No activar el enlace sobre el que terminó el gesto.
    event.preventDefault();
    setActiveTab(x < 0 ? "portales" : "frecuentes");
  }

  return (
    <section aria-label="Accesos de Inicio">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="gap-3">
        <TabsList
          data-tour="shortcuts"
          aria-label="Tipo de acceso"
          activateOnFocus
          loopFocus={false}
          className="relative isolate grid w-full grid-cols-2 bg-transparent p-0 group-data-horizontal/tabs:h-auto"
        >
          <span aria-hidden="true" className="pointer-events-none absolute inset-0">
            <span
              className={cn(
                "block h-full w-1/2 rounded-lg bg-uct-primary-light bg-linear-to-r from-uct-primary/25 to-uct-primary/8 ring-1 ring-uct-primary/20 ring-inset transition-transform dark:from-uct-primary/50 dark:to-uct-primary/15",
                slideTransition,
                activeTab === "portales" && "translate-x-full",
              )}
            />
          </span>
          {shortcutGroups.map(({ id, title }) => {
            const Icon = id === "frecuentes" ? MdGridView : MdLanguage;

            return (
              <TabsTrigger
                key={id}
                value={id}
                className={cn(
                  "group/access-tab z-10 h-full min-h-11 cursor-pointer rounded-lg px-2 py-2 text-center text-xs leading-snug font-semibold whitespace-normal select-none",
                  "text-uct-base-text hover:text-uct-base-text dark:text-uct-base-text dark:hover:text-uct-base-text data-active:bg-transparent data-active:text-uct-base-text dark:data-active:border-transparent dark:data-active:bg-transparent dark:data-active:text-uct-base-text group-data-[variant=default]/tabs-list:data-active:shadow-none",
                  "transition-none focus-visible:border-transparent focus-visible:ring-0 focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-uct-primary",
                )}
              >
                <Icon aria-hidden="true" className="size-4 opacity-65 transition-opacity duration-150 group-hover/access-tab:opacity-100 group-data-active/access-tab:opacity-100 motion-reduce:transition-none" />
                <span>{title}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        <div
          ref={viewportRef}
          className={cn("-m-1 overflow-clip touch-pan-y touch-pinch-zoom transition-[height]", slideTransition)}
          onTouchStart={(event) => {
            touchStart.current = event.touches.length === 1 ? event.touches[0] : null;
          }}
          onTouchEnd={handleSwipe}
          onTouchCancel={() => { touchStart.current = null; }}
        >
          <div className={cn("flex items-start transition-transform", slideTransition, activeTab === "portales" && "-translate-x-full")}>
            {shortcutGroups.map(({ id, items }) => {
              const active = activeTab === id;

              return (
                <TabsContent
                  key={id}
                  value={id}
                  keepMounted
                  hidden={false}
                  inert={!active}
                  aria-hidden={!active}
                  ref={active ? activePanelRef : undefined}
                  className={cn("@container w-full flex-none p-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-uct-primary", !active && "h-0")}
                >
                  <ShortcutGrid items={items} portals={id === "portales"} />
                </TabsContent>
              );
            })}
          </div>
        </div>
      </Tabs>
    </section>
  );
}
