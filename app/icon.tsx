import { ImageResponse } from "next/og";

export const size = {
  width: 32,
  height: 32,
};

export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: "7px",
          background: "#143326",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M3 18.5L9.5 8.5L14 14.5L16.8 11L21 18.5H3Z"
            fill="#f8f7f4"
          />
          <circle cx="17.5" cy="6.5" r="2.2" fill="#e07b5c" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
