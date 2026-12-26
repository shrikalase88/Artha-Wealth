"use client";

import { useEffect } from "react";
import { preload } from "swr";

const safeFetcher = (url: string) =>
  fetch(url)
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null);

export function Prefetcher() {
  useEffect(() => {
    preload("/api/v1/market/summary?region=india", safeFetcher);
    preload("/api/v1/market/currency", safeFetcher);
    preload("/api/v1/market/top-funds", safeFetcher);
  }, []);

  return null;
}
