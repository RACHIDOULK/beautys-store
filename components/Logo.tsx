import React from "react";
import Link from "next/link";

interface LogoProps {
  size?: "sm" | "md" | "lg";
}

export default function Logo({ size = "md" }: LogoProps) {
  const sizeClasses = {
    sm: "text-2xl tracking-[0.2em]",
    md: "text-3xl sm:text-[36px] tracking-[0.22em]",
    lg: "text-4xl sm:text-[44px] tracking-[0.24em]",
  }[size];

  return (
    <Link
      href="/"
      aria-label="BEAUTYS - Accueil"
      style={{ fontFamily: "var(--font-cormorant), Georgia, serif" }}
      className={`${sizeClasses} group inline-flex select-none items-baseline font-semibold leading-none transition-opacity hover:opacity-85`}
    >
      <span className="text-[#1F1F1F]">BEAUT</span>
      <span className="font-bold italic text-[#C58F99]">YS</span>
    </Link>
  );
}
