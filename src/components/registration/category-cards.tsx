import { Crest } from "@/components/layout/logo";
import { formatRupiah, type MembershipCategory } from "@/lib/membership";
import { cn } from "@/lib/utils";

interface CardTheme {
  /** Card surface: brushed-metal look, light falling from the top left */
  background: string;
  text: string;
  line: string;
}

const themes = {
  gold: {
    background: "linear-gradient(115deg, #C9962E 0%, #F3D886 24%, #E2B64C 46%, #F8E7AE 62%, #D3A03A 82%, #B9852A 100%)",
    text: "text-[#2B1D03]",
    line: "border-[#2B1D03]/25",
  },
  silver: {
    background: "linear-gradient(125deg, #B4BAC1 0%, #E9ECEF 34%, #C9CED4 62%, #A9B0B8 100%)",
    text: "text-[#1B1F24]",
    line: "border-[#1B1F24]/20",
  },
  bronze: {
    background: "linear-gradient(125deg, #7A4420 0%, #9A5C31 34%, #8C5129 64%, #6B3A1A 100%)",
    text: "text-[#FFF3E8]",
    line: "border-[#FFF3E8]/30",
  },
  green: {
    background: "linear-gradient(125deg, #0F5132 0%, #1E7A4D 34%, #166240 64%, #0C4429 100%)",
    text: "text-[#EDFBF3]",
    line: "border-[#EDFBF3]/30",
  },
  neutral: {
    background: "#FFFFFF",
    text: "text-night",
    line: "border-paper-line",
  },
} satisfies Record<string, CardTheme>;

/** The code never changes, so colors stay right even if the admin renames a category. */
const themeByCode: Record<string, CardTheme> = {
  premium: themes.gold,
  middle: themes.silver,
  bottom: themes.bronze,
  renewal: themes.green,
};

/** Category picker styled as member cards: Premium is the large gold card, the rest sit below it. */
export function CategoryCards({
  categories,
  season,
  value,
  onChange,
  describedBy,
}: {
  categories: MembershipCategory[];
  season: string;
  value: string;
  onChange: (id: string) => void;
  describedBy?: string;
}) {
  return (
    <div role="radiogroup" aria-label="Kategori member" aria-describedby={describedBy} className="grid gap-4 sm:grid-cols-3">
      {categories.map((item, index) => {
        const selected = item.id === value;
        // Once a card is picked, the others step back: smaller and plain gray, still readable and clickable
        const dimmed = value !== "" && !selected;
        const featured = item.code === "premium";
        const theme = themeByCode[item.code] ?? (item.isRenewal ? themes.green : themes.neutral);
        return (
          <label
            key={item.id}
            // Second half of a double click: ignore it, or it would undo the choice just made
            onClick={(event) => {
              if (event.detail > 1) event.preventDefault();
            }}
            className={cn(
              "relative isolate flex cursor-pointer flex-col overflow-hidden rounded-[1.75rem] transition duration-300 ease-out motion-reduce:transition-none",
              "has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand motion-safe:hover:-translate-y-1",
              dimmed ? "scale-[0.94] bg-[#DDDDDA] text-[#4A4C50]" : theme.text,
              featured ? "p-6 sm:col-span-3 sm:p-8" : "p-5",
              !dimmed && (featured ? "shadow-[0_18px_40px_-18px_rgba(150,105,20,0.75)]" : "shadow-[0_12px_28px_-18px_rgba(11,12,14,0.6)]"),
              theme === themes.neutral && "border border-paper-line",
              selected && "z-10 scale-[1.02] ring-3 ring-night ring-offset-4 ring-offset-paper",
            )}
          >
            {/* The metal surface is its own layer so it can fade to gray */}
            <span
              aria-hidden="true"
              style={{ background: theme.background }}
              className={cn("absolute inset-0 -z-10 transition-opacity duration-300 ease-out motion-reduce:transition-none", dimmed && "opacity-0")}
            />
            <input
              id={index === 0 ? "field-category" : undefined}
              type="radio"
              name="categoryId"
              aria-label={`${item.name}, ${formatRupiah(item.price)}`}
              value={item.id}
              checked={selected}
              onChange={() => onChange(item.id)}
              // Clicking the chosen card again clears the choice
              onClick={() => {
                if (selected) onChange("");
              }}
              className="sr-only"
            />

            <span className="flex items-start justify-between gap-3">
              <span>
                {featured && <span className="mb-2 block text-xs font-semibold">Member Arzyfa FC {season}</span>}
                <span className={cn("block font-display uppercase leading-none", featured ? "text-5xl sm:text-6xl" : "text-3xl")}>{item.name}</span>
              </span>
              {featured ? <Crest size={64} className={cn("transition duration-300 motion-reduce:transition-none", dimmed && "opacity-60 grayscale")} /> : <SelectedMark selected={selected} />}
            </span>

            <span className={cn("block font-display leading-none", featured ? "mt-6 text-4xl sm:text-5xl" : "mt-5 text-3xl")}>{formatRupiah(item.price)}</span>
            <span className="mt-2 text-sm font-medium">
              {item.isRenewal ? "Khusus member lama, tanpa jersey" : item.includesJersey ? "Termasuk jersey" : "Tanpa jersey"}
            </span>

            {item.includes.length > 0 && (
              <ul className={cn("mt-5 border-t pt-4 text-sm font-medium", dimmed ? "border-[#4A4C50]/20" : theme.line, featured ? "grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4" : "space-y-1.5")}>
                {item.includes.map((thing) => (
                  <li key={thing}>{thing}</li>
                ))}
              </ul>
            )}

            {featured && (
              <span className="mt-6 flex items-center gap-3 text-sm font-bold">
                <SelectedMark selected={selected} />
                {selected ? "Dipilih" : "Pilih Premium"}
              </span>
            )}
          </label>
        );
      })}
    </div>
  );
}

function SelectedMark({ selected }: { selected: boolean }) {
  return (
    <span aria-hidden="true" className={cn("flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-current", selected && "border-night bg-night text-paper")}>
      {selected && (
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3.5 8.5 3 3 6-7" />
        </svg>
      )}
    </span>
  );
}
