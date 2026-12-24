import Image from "next/image";

// A picture of a 3D scene, once for light and once for dark mode. CSS picks, and the browser loads only the one it shows.
export function StillScene({ name, className }: { name: "city" | "planets"; className: string }) {
  const size = name === "city" ? { width: 1400, height: 755 } : { width: 1000, height: 872 };
  return (
    <>
      <Image src={`/${name}-light.webp`} alt="" {...size} unoptimized className={`${className} dark:hidden`} />
      <Image src={`/${name}-dark.webp`} alt="" {...size} unoptimized className={`${className} hidden dark:block`} />
    </>
  );
}
