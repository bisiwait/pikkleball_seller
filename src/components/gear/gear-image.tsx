import Image from "next/image";

interface GearImageProps {
  imageUrl: string | null;
  alt: string;
  brand: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}

export function GearImage({
  imageUrl,
  alt,
  brand,
  className = "",
  sizes = "(max-width: 768px) 100vw, 33vw",
  priority = false,
}: GearImageProps) {
  if (imageUrl) {
    return (
      <div className={`relative overflow-hidden bg-white ${className}`}>
        <Image
          src={imageUrl}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          loading={priority ? undefined : "lazy"}
          className="object-contain p-2"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex items-center justify-center bg-gradient-to-br from-zinc-100 to-zinc-200 text-sm font-medium text-zinc-400 ${className}`}
    >
      {brand}
    </div>
  );
}
