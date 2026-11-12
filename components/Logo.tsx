import Image from "next/image";
import Link from "next/link";

export function Logo({
  variant = "rose",
  height = 44,
  href = "/",
  priority = false,
}: {
  variant?: "gold" | "white" | "rose";
  height?: number;
  href?: string | null;
  priority?: boolean;
}) {
  const w = Math.round(height * (1259 / 576));
  const img = (
    <Image
      src={`/brand/logo-${variant}.png`}
      alt="AMOLÍ"
      width={w}
      height={height}
      priority={priority}
      style={{ height, width: "auto" }}
    />
  );
  if (href === null) return img;
  return (
    <Link href={href} aria-label="AMOLÍ — inicio" className="inline-flex">
      {img}
    </Link>
  );
}
