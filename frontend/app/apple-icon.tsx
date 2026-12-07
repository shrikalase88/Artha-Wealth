import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          background: "#FFFFFF",
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "36px",
        }}
      >
        <svg width="116" height="116" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M24 6L6 38H16L24 23.5L32 38H42L24 6Z" fill="#18181B" />
          <path d="M24 16.5L19 26H29L24 16.5Z" fill="#FFFFFF" />
          <path d="M24 27L21 33H27L24 27Z" fill="#10B981" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
