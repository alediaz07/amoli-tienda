import Image from "next/image";

/** Imagen de sitio (archivo en /public o foto subida desde el panel como data-URL). */
export function SiteImage({
  src,
  alt,
  sizes = "100vw",
  priority = false,
  className = "",
  style,
}: {
  src: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={src.startsWith("data:") || src.startsWith("blob:")}
      className={`object-cover ${className}`}
      style={style}
    />
  );
}
