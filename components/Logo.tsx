import React from "react";
import Link from "next/link";

interface LogoProps {
  size?: "sm" | "md" | "lg";
}

export default function Logo({ size = "md" }: LogoProps) {
  const stylesBySize = {
    sm: {
      word: "text-2xl tracking-[0.2em]",
      line: "w-14 h-[2px]",
      diamond: "w-1.5 h-1.5",
    },
    md: {
      word: "text-3xl sm:text-[34px] tracking-[0.22em]",
      line: "w-20 h-[2px]",
      diamond: "w-2 h-2",
    },
    lg: {
      word: "text-4xl sm:text-[42px] tracking-[0.24em]",
      line: "w-24 h-[2.5px]",
      diamond: "w-2 h-2",
    },
  }[size];

  return (
    <Link
      href="/"
      aria-label="BEAUTYS - Accueil"
      className="group inline-flex select-none flex-col items-center"
    >
      <span
        style={{ fontFamily: "var(--font-el-messiri), sans-serif" }}
        className={`${stylesBySize.word} leading-none font-bold text-[#1F1F1F] transition-colors group-hover:text-[#2E2A28]`}
      >
        BEAUTYS
      </span>

      {/* لمسة مغربية هندسية بسيطة: خط مزدوج يتوسطه معين صغير */}
      <span className="mt-1.5 flex w-full items-center justify-center gap-1.5">
        <span
          className={`${stylesBySize.line} rounded-full bg-gradient-to-r from-transparent via-[#C58F99] to-[#C58F99]`}
        />
        <span
          className={`${stylesBySize.diamond} shrink-0 rotate-45 bg-[#C58F99]`}
        />
        <span
          className={`${stylesBySize.line} rounded-full bg-gradient-to-l from-transparent via-[#1F1F1F]/70 to-[#1F1F1F]/70`}
        />
      </span>
    </Link>
  );
}
