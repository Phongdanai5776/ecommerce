"use client";

import { useState } from "react";
import type { ProductImage } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ImageGallery({ images, alt }: { images: ProductImage[]; alt: string }) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];

  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row lg:sticky lg:top-28 lg:self-start">
      <div className="flex gap-2 sm:flex-col">
        {images.map((img, i) => (
          <button
            key={img.id}
            onMouseEnter={() => setActive(i)}
            onClick={() => setActive(i)}
            className={cn(
              "size-12 overflow-hidden rounded-md border p-0.5",
              i === active ? "border-link ring-2 ring-link/40" : "hover:border-link",
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.thumbUrl ?? img.url ?? "/placeholder.svg"} alt="" className="h-full w-full object-contain" />
          </button>
        ))}
      </div>
      <div className="flex aspect-square flex-1 items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={current?.url ?? "/placeholder.svg"} alt={alt} className="max-h-full max-w-full object-contain" />
      </div>
    </div>
  );
}
