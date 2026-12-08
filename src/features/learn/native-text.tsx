import clsx from "clsx";

/**
 * Native-script text. `lang` and `dir` live on this element only, so the
 * surrounding English interface keeps its own language and direction.
 */
export function NativeText({
  text,
  bcp47,
  rtl,
  className,
}: {
  text: string;
  bcp47: string;
  rtl: boolean;
  className?: string;
}) {
  return (
    <span lang={bcp47} dir={rtl ? "rtl" : "ltr"} className={clsx("native", className)}>
      {text}
    </span>
  );
}
