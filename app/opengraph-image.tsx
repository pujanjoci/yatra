import { ImageResponse } from "next/og";
import { SITE_CONFIG } from "@/lib/config/site";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: "#0d1210",
          color: "#f2f0eb",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "18px",
          }}
        >
          <div
            style={{
              width: "52px",
              height: "52px",
              borderRadius: "12px",
              background: "#143326",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg
              width="34"
              height="34"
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
          <span
            style={{
              fontSize: "34px",
              fontWeight: 700,
              letterSpacing: "-0.02em",
            }}
          >
            {SITE_CONFIG.name}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            maxWidth: "900px",
          }}
        >
          <div
            style={{
              fontSize: "64px",
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
              color: "#ffffff",
            }}
          >
            Buses, flights, hotels, and daily trip planning for Nepal.
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#94a3b8",
              lineHeight: 1.4,
            }}
          >
            Kathmandu · Pokhara · Chitwan · Mustang · Lumbini · Nagarkot
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #1e293b",
            paddingTop: "28px",
            fontSize: "20px",
            color: "#cbd5e1",
          }}
        >
          <span>Intercity Buses & Flights</span>
          <span>Hotels & Rooms</span>
          <span>Helicopter Charters</span>
          <span>Vehicle Rentals</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
