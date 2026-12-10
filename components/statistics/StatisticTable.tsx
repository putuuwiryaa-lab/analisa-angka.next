import { useMemo, useState } from "react";
import Link from "next/link";
import {
  type MarketStatistic,
  marketUrl,
  movementText,
  movementTone,
} from "@/lib/analysis/statistics";
import { formatMarketName } from "@/lib/markets/format";

type SortKey = "rank" | "wins15" | "wins5";

export function StatisticTable({
  items,
  filterLabel,
}: {
  items: MarketStatistic[];
  filterLabel: string;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const sortedItems = useMemo(() => {
    if (sortKey === "rank") return items;
    const copy = [...items];
    const value = (item: MarketStatistic) =>
      sortKey === "wins15" ? item.wins_15 : item.wins_last_5;
    copy.sort((a, b) => (sortDir === "desc" ? value(b) - value(a) : value(a) - value(b)));
    return copy;
  }, [items, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const sortButton = (label: string, key: SortKey) => (
    <button
      type="button"
      onClick={() => toggleSort(key)}
      aria-label={`Urutkan menurut ${label}`}
      className={`font-bold hover:text-text ${sortKey === key ? "text-text" : "text-text-muted"}`}
    >
      {label}
      {sortKey === key ? (sortDir === "desc" ? " ↓" : " ↑") : ""}
    </button>
  );

  return (
    <div className="desktop-result-enter depth-1 hidden overflow-hidden rounded-2xl border lg:block">
      <table className="w-full table-fixed text-left text-sm">
        <caption className="sr-only">
          Ranking Pasaran — {filterLabel}. Riwayat dari 15 hasil dan terbaru dari 5 hasil terakhir.
        </caption>
        <colgroup>
          <col className="w-12" />
          <col />
          <col className="w-28" />
          <col className="w-28" />
          <col className="w-24" />
        </colgroup>
        <thead className="border-b border-border-soft bg-white/[0.035] text-[13px] text-text-muted">
          <tr>
            <th scope="col" className="px-3 py-3 text-center">
              #
            </th>
            <th scope="col" className="px-3 py-3">
              Pasaran
            </th>
            <th scope="col" className="px-3 py-3 text-center" aria-sort={sortKey === "wins15" ? (sortDir === "desc" ? "descending" : "ascending") : undefined}>
              {sortButton("Riwayat", "wins15")}
            </th>
            <th scope="col" className="px-3 py-3 text-center" aria-sort={sortKey === "wins5" ? (sortDir === "desc" ? "descending" : "ascending") : undefined}>
              {sortButton("Terbaru", "wins5")}
            </th>
            <th scope="col" className="px-3 py-3">
              <span className="sr-only">Tindakan</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {sortedItems.map((item, index) => {
            const name = formatMarketName(item.market_name, item.market_id);
            const movement = movementText(item.rank_movement);
            const tone = movementTone(item);
            return (
              <tr
                key={item.id || item.market_id}
                data-desktop-reveal="fade"
                data-motion-key={`${filterLabel}:${item.wins_15}:${item.wins_last_5}`}
                className={`border-b border-border-soft last:border-0 hover:bg-white/[0.04] ${index === 0 ? "accent-bg-soft" : ""}`}
              >
                <td className="num px-2 py-3 text-center font-black text-text-muted">
                  {index + 1}
                </td>
                <th scope="row" className="break-words px-2 py-3 font-bold leading-5 text-text">
                  {name}
                  {movement ? (
                    <span
                      role="img"
                      className="mt-1 block w-fit rounded-md border px-1.5 text-xs font-semibold"
                      style={{
                        color: tone.text,
                        backgroundColor: tone.bg,
                        borderColor: tone.border,
                      }}
                      aria-label={
                        Number(item.rank_movement) > 0
                          ? `Naik ${item.rank_movement} peringkat`
                          : Number(item.rank_movement) < 0
                            ? `Turun ${Math.abs(Number(item.rank_movement))} peringkat`
                            : "Peringkat tetap"
                      }
                    >
                      {movement}
                    </span>
                  ) : null}
                </th>
                <td className="num accent-text px-2 py-3 text-center font-black">
                  {item.wins_15}/15
                </td>
                <td className="num accent-text px-2 py-3 text-center font-black">
                  {item.wins_last_5}/5
                </td>
                <td className="px-2 py-3">
                  <Link
                    href={marketUrl(item)}
                    prefetch={false}
                    aria-label={`Buka pasaran ${name}`}
                    className="accent-bg-soft accent-border accent-text flex min-h-10 items-center justify-center rounded-xl border px-2 text-xs font-bold hover:bg-white/[0.08]"
                  >
                    Buka
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
