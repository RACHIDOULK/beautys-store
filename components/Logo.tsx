import Link from "next/link";

interface LogoProps {
  size?: "sm" | "md" | "lg";
}

export default function Logo({ size = "md" }: LogoProps) {
  const sizeClasses = {
    sm: "text-xl",
    md: "text-2xl sm:text-[26px]",
    lg: "text-3xl",
  }[size];

  return (
    <Link
      href="/"
      style={{ fontFamily: "var(--font-el-messiri), sans-serif" }}
      className={`${sizeClasses} inline-flex select-none items-baseline font-semibold tracking-[0.14em] text-[#1F1F1F]`}
    >
      <span>BEAUTYS</span>
      <span className="font-bold text-[#C58F99]">.MA</span>
    </Link>
  );
}
