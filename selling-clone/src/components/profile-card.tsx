import { MapPin, Star } from "lucide-react";
import { img, type Showcase } from "@/lib/data";

function Cover({ s }: { s: Showcase }) {
  if (s.cover.kind === "photo") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={img(s.cover.seed, 1200, 440)} alt="" className="h-full w-full object-cover" />;
  }
  const { words, from, to } = s.cover;
  const line = words.join(" ");
  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: `linear-gradient(180deg, ${from}, ${to})` }}>
      {/* Repeated outlined type, last line solid — the "poster" look of the original covers */}
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-[0.82] text-white">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`text-[72px] font-black tracking-[-0.04em] whitespace-nowrap uppercase ${i === 3 ? "" : "outline-text"}`}
            style={{ opacity: 0.35 + i * 0.2, transform: `translateX(${(i - 1.5) * 18}px)` }}
          >
            {line}
          </span>
        ))}
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
    </div>
  );
}

export function ProfileCard({ s }: { s: Showcase }) {
  const stats = [
    { v: s.earned, l: "รายได้" },
    { v: s.orders, l: "ออร์เดอร์" },
    { v: s.rehires, l: "จ้างซ้ำ" },
    { v: <span className="inline-flex items-center gap-0.5"><Star className="size-3.5 fill-current" />{s.rating}</span>, l: "คะแนน" },
  ];
  return (
    <article className="w-[min(880px,92vw)] overflow-hidden rounded-[28px] bg-white shadow-[0_2px_4px_rgba(0,0,0,.06),0_30px_80px_rgba(0,0,0,.10)] ring-1 ring-black/5">
      <div className="h-[200px] sm:h-[230px]">
        <Cover s={s} />
      </div>
      <div className="relative px-6 pt-12 pb-6 sm:px-8">
        <span className="absolute -top-10 left-6 block size-20 overflow-hidden rounded-full border-4 border-white bg-line sm:left-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img(`${s.seed}-face`, 160)} alt="" className="size-full object-cover" />
        </span>
        <h3 className="text-[22px] font-semibold tracking-[-0.02em]">{s.name}</h3>
        <p className="text-[13px] text-muted">
          {s.handle} · {s.followers} ผู้ติดตาม
        </p>
        <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-ink-2">{s.bio}</p>
        <p className="mt-2 flex items-center gap-1 text-[13px] text-muted">
          <MapPin className="size-3.5" /> กรุงเทพฯ, ประเทศไทย
        </p>

        <div className="mt-5 grid grid-cols-4 divide-x divide-line rounded-2xl border border-line py-3 text-center">
          {stats.map((x) => (
            <div key={x.l}>
              <div className="text-[17px] font-semibold tabular-nums">{x.v}</div>
              <div className="text-[12px] text-muted">{x.l}</div>
            </div>
          ))}
        </div>

        <nav className="mt-5 flex gap-6 border-b border-line text-[14px]">
          {["ผลงาน", "บริการ", "รีวิว", "เกี่ยวกับ"].map((t, i) => (
            <span key={t} className={`-mb-px pb-2.5 ${i === 0 ? "border-b-2 border-ink font-semibold" : "text-muted"}`}>
              {t}
            </span>
          ))}
        </nav>

        <div className="mt-4 grid grid-cols-3 gap-3">
          {[1, 2, 3].map((n) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={n} src={img(`${s.seed}-work${n}`, 400, 300)} alt="" className="aspect-[4/3] w-full rounded-xl object-cover" />
          ))}
        </div>
      </div>
    </article>
  );
}
