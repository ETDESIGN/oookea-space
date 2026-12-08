import { OOOKEA_MARK_PATH, OOOKEA_MARK_VIEWBOX } from "@/lib/oookea-mark";

/** The Oookea mark (currentColor). Sheet proportion: mark ink = 54% of its tile's height, e.g.
 *  <OookeaMark className="h-[54%] w-auto text-white" /> inside a fixed-height tile, or h-6 standalone. */
export function OookeaMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox={OOOKEA_MARK_VIEWBOX} width={848} height={766} className={className} fill="currentColor"
      aria-hidden={title ? undefined : true} role={title ? "img" : undefined}>
      {title ? <title>{title}</title> : null}
      <path fillRule="evenodd" d={OOOKEA_MARK_PATH} />
    </svg>
  );
}
