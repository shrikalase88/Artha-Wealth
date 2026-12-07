"use client";

import { useEffect } from "react";
import { preload } from "swr";

const rawBackend = (process.env.NEXT_PUBLIC_BACKEND_URL || "").trim().replace(/\/+$/, "");
const BACKEND_URL =
  rawBackend && !rawBackend.includes("localhost") && !rawBackend.includes("127.0.0.1")
    ? rawBackend
    : "";

const safeFetcher = (url: string) =>
  fetch(url)
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null);

export function Prefetcher() {
  useEffect(() => {
    preload(`${BACKEND_URL}/api/v1/market/summary?region=india`, safeFetcher);
    preload(`${BACKEND_URL}/api/v1/market/currency`, safeFetcher);
    preload(`${BACKEND_URL}/api/v1/market/top-funds`, safeFetcher);
  }, []);

  return null;
}
