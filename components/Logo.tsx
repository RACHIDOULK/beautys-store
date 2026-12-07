import React from "react";
import Link from "next/link";

interface LogoProps {
  size?: "sm" | "md" | "lg";
}

export default function Logo({ size = "md" }: LogoProps) {
  const sizeClasses = {
    sm: "text-xl tracking-[0.18em]",
    md: "text-2xl sm:text-[32px] tracking-[0.2em]",
    lg: "text-3xl sm:text-[40px] tracking-[0.22em]",
  }[size];

  return (
    <Link
      href="/"
      aria-label="BEAUTYS - Accueil"
      style={{ fontFamily: "var(--font-cinzel), var(--font-el-messiri), serif" }}
      className={`${sizeClasses} group inline-flex select-none items-baseline font-bold leading-none transition-opacity hover:opacity-85`}
    >
      <span className="text-[#1F1F1F]">BEAUT</span>
      <span className="text-[#C58F99]">YS</span>
    </Link>
  );
}
