import React from "react";
import Link from "next/link";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  tone?: "dark" | "light";
}

export default function Logo({ size = "md", tone = "dark" }: LogoProps) {
  const sizeClasses = {
    sm: "text-2xl tracking-[0.18em]",
    md: "text-3xl sm:text-[34px] tracking-[0.2em]",
    lg: "text-4xl sm:text-[42px] tracking-[0.22em]",
  }[size];

  return (
    <Link
      href="/"
      aria-label="BEAUTYS - Accueil"
      style={{
        fontFamily: "var(--font-el-messiri), sans-serif",
        WebkitTextStroke: "0.4px currentColor",
      }}
      className={`${sizeClasses} group inline-flex select-none items-baseline font-bold leading-none transition-opacity hover:opacity-85`}
    >
      <span className={tone === "light" ? "text-white" : "text-[#1F1F1F]"}>
        BEAUT
      </span>
      <span className="text-[#C2185B]">YS</span>
    </Link>
  );
}
