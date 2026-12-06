import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "38px",
          background: "#263932",
        }}
      >
        <svg width="124" height="124" viewBox="0 0 48 48" fill="none">
          <path
            d="M24 7.5 8.5 40h6.2L24 20.4 33.3 40h6.2L24 7.5Z"
            fill="#F1F5F1"
          />
          <path
            d="M13.2 29.4c3.4-2.1 6.7-2.1 10.1 0 3.3 2.1 6.7 2.1 10.1 0"
            stroke="#B3C49F"
            strokeLinecap="round"
            strokeWidth="2.4"
          />
          <path
            d="M17.2 11.7c2-1.6 4.3-2.4 6.8-2.4s4.8.8 6.8 2.4"
            stroke="#F1F5F1"
            strokeLinecap="round"
            strokeOpacity=".7"
            strokeWidth="1.5"
          />
        </svg>
      </div>
    ),
    size,
  );
}
