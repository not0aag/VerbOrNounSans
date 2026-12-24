#!/usr/bin/env python3
from pathlib import Path

ICONS = {
    "home": ("#7a2e1f", "M12 28 L32 12 L52 28 V52 H12 Z M26 52 V36 H38 V52"),
    "door": ("#8a4b2f", "M20 12 H44 V52 H20 Z M38 32 H41"),
    "window": ("#2f5d73", "M14 14 H50 V50 H14 Z M32 14 V50 M14 32 H50"),
    "chair": ("#6b4f3a", "M20 18 H44 V34 H20 Z M18 34 H46 V40 H18 Z M22 40 V52 M42 40 V52"),
    "table": ("#7a5a32", "M12 24 H52 V30 H12 Z M18 30 V50 M46 30 V50"),
    "lamp": ("#c9842a", "M32 12 V22 M22 22 H42 L38 36 H26 Z M28 36 V50 H36 V36"),
    "bed": ("#5b4b8a", "M12 34 H52 V46 H12 Z M12 28 H28 V34 H12 Z M16 46 V52 M48 46 V52"),
    "book": ("#7a2e1f", "M16 14 H46 V50 H16 Z M22 14 V50 M28 22 H40 M28 30 H40"),
    "water": ("#1d6f8a", "M32 12 C32 12 18 30 18 40 A14 14 0 0 0 46 40 C46 30 32 12 32 12 Z"),
    "food": ("#b45309", "M16 36 H48 C48 46 16 46 16 36 Z M20 36 C20 24 44 24 44 36"),
    "friend": ("#0f6e6b", "M24 22 A6 6 0 1 0 24.1 22 M40 22 A6 6 0 1 0 40.1 22 M14 48 C14 38 34 38 34 48 M30 48 C30 38 50 38 50 48"),
    "family": ("#7a2e1f", "M20 24 A5 5 0 1 0 20.1 24 M32 20 A6 6 0 1 0 32.1 20 M44 24 A5 5 0 1 0 44.1 24 M12 50 C12 40 28 40 28 50 M24 50 C24 38 40 38 40 50 M36 50 C36 40 52 40 52 50"),
    "person": ("#3f3a34", "M32 16 A8 8 0 1 0 32.1 16 M18 52 C18 38 46 38 46 52"),
    "read": ("#1e3a5f", "M12 18 H30 V48 H12 Z M34 18 H52 V48 H34 Z"),
    "write": ("#7a2e1f", "M16 46 L40 22 L46 28 L22 52 H16 Z M38 20 L44 14 L50 20 L44 26"),
    "walk": ("#0f6e6b", "M30 16 A5 5 0 1 0 30.1 16 M28 24 L22 36 L30 34 L34 50 M30 34 L40 40 L46 50"),
    "eat": ("#b45309", "M20 14 V30 C20 36 28 36 28 30 V14 M24 14 V50 M40 14 C48 14 48 28 40 32 V50"),
    "sleep": ("#5b4b8a", "M18 36 H46 V46 H18 Z M22 28 H34 V36 H22 Z M40 18 A10 10 0 1 0 50 30"),
    "play": ("#c9842a", "M32 14 A18 18 0 1 0 32.1 14 M32 14 V50 M14 32 H50"),
    "see": ("#1d6f8a", "M10 32 C18 18 46 18 54 32 C46 46 18 46 10 32 Z M32 32 A6 6 0 1 0 32.1 32"),
    "listen": ("#0f6e6b", "M22 24 C22 16 42 16 42 28 C42 36 34 36 34 42 M22 24 V40 C22 46 30 46 30 40"),
    "speak": ("#7a2e1f", "M14 18 H42 V36 H26 L18 44 V36 H14 Z M46 24 H52 M46 30 H50"),
    "run": ("#b45309", "M34 16 A5 5 0 1 0 34.1 16 M30 24 L22 32 L30 34 L26 50 M32 34 L42 30 L50 38"),
    "school": ("#1e3a5f", "M10 28 L32 14 L54 28 V50 H10 Z M26 50 V36 H38 V50"),
    "question": ("#7a2e1f", "M32 14 A14 14 0 1 0 32.1 14 M32 40 V42 M32 24 C32 20 38 20 38 26 C38 30 32 30 32 34"),
    "thought": ("#5b4b8a", "M18 28 C18 16 46 16 46 28 C46 36 40 38 36 42 H24 C18 40 18 34 18 28 Z M26 48 H34"),
    "grammar": ("#7a2e1f", "M16 16 H48 V48 H16 Z M22 24 H42 M22 32 H38 M22 40 H34"),
    "nature": ("#2f6b3a", "M32 50 V30 M32 30 C20 30 16 18 28 16 C30 10 40 12 40 20 C50 20 50 32 40 32"),
    "travel": ("#1d6f8a", "M12 40 H52 L46 28 H18 Z M20 40 A4 4 0 1 0 20.1 40 M44 40 A4 4 0 1 0 44.1 40"),
    "work": ("#6b4f3a", "M18 24 H46 V48 H18 Z M24 24 V18 H40 V24"),
    "time": ("#1e3a5f", "M32 14 A18 18 0 1 0 32.1 14 M32 22 V32 L40 36"),
}

TEMPLATE = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-hidden="true">
  <rect width="64" height="64" rx="18" fill="{bg}"/>
  <path d="{path}" fill="none" stroke="#fff8ee" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
"""


def main() -> None:
    out = Path(__file__).resolve().parents[1] / "public" / "assets" / "icons"
    out.mkdir(parents=True, exist_ok=True)
    for name, (bg, path) in ICONS.items():
        (out / f"{name}.svg").write_text(TEMPLATE.format(bg=bg, path=path), encoding="utf-8")
    print(f"Wrote {len(ICONS)} icons to {out}")


if __name__ == "__main__":
    main()
