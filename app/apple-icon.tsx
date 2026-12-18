import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: "40px",
          background: "#c53c33",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg
          width="116"
          height="116"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M3 18.5L9.5 8.5L14 14.5L16.8 11L21 18.5H3Z"
            fill="#ffffff"
          />
          <circle cx="17.5" cy="6.5" r="2.2" fill="#ffffff" opacity="0.88" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
