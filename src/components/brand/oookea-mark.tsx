import { OOOKEA_MARK_PATH, OOOKEA_MARK_VIEWBOX } from "@/lib/oookea-mark";

/** The Oookea mark. Inherits colour from `currentColor` - e.g. <OookeaMark className="h-[62%] w-auto text-white" />
 *  inside a fixed-height tile, or `h-6 w-auto` standalone. */
export function OookeaMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox={OOOKEA_MARK_VIEWBOX} width={246} height={236} className={className} fill="currentColor" aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}>
      {title ? <title>{title}</title> : null}
      <path fillRule="evenodd" d={OOOKEA_MARK_PATH} />
    </svg>
  );
}
