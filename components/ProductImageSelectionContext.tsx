"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type ProductImageSelection = {
  selectedImageUrl: string | null;
  setSelectedImageUrl: (url: string | null) => void;
};

const ProductImageSelectionContext = createContext<ProductImageSelection | null>(null);

export function ProductImageSelectionProvider({
  initialImageUrl,
  children,
}: {
  initialImageUrl: string | null;
  children: ReactNode;
}) {
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(initialImageUrl);
  return (
    <ProductImageSelectionContext.Provider value={{ selectedImageUrl, setSelectedImageUrl }}>
      {children}
    </ProductImageSelectionContext.Provider>
  );
}

export function useProductImageSelection() {
  return useContext(ProductImageSelectionContext);
}
