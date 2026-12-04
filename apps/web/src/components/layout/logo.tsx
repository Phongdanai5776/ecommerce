import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, dark = false }: { className?: string; dark?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="brand2.store"
      className={cn(
        "flex shrink-0 items-baseline rounded-sm border border-transparent px-2 py-1 text-2xl font-extrabold tracking-tight",
        dark ? "text-foreground" : "text-white hover:border-white",
        className,
      )}
    >
      brand2<span className="text-brand">.store</span>
    </Link>
  );
}
