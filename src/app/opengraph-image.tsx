import { ImageResponse } from "next/og";

export const alt = "ATMOS — premium weather intelligence";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          padding: "84px",
          position: "relative",
          overflow: "hidden",
          color: "#f0f5f1",
          background: "linear-gradient(135deg, #17282d 0%, #233a3c 100%)",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: "-70px",
            top: "-185px",
            width: "560px",
            height: "560px",
            borderRadius: "50%",
            border: "1px solid rgba(198, 218, 204, .14)",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: "40px",
            bottom: "-250px",
            width: "520px",
            height: "520px",
            borderRadius: "50%",
            background: "rgba(179, 196, 159, .08)",
          }}
        />
        <div
          style={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                width: "76px",
                height: "76px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "22px",
                background: "#314a42",
              }}
            >
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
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
            <div style={{ display: "flex", flexDirection: "column", gap: "7px" }}>
              <span style={{ fontSize: "30px", fontWeight: 700, letterSpacing: "8px" }}>
                ATMOS
              </span>
              <span style={{ color: "#b3c49f", fontSize: "12px", letterSpacing: "3px" }}>
                WEATHER INTELLIGENCE
              </span>
            </div>
          </div>
          <div
            style={{
              width: "72px",
              height: "1px",
              marginTop: "54px",
              background: "#b3c49f",
            }}
          />
          <h1
            style={{
              maxWidth: "800px",
              margin: "28px 0 14px",
              fontFamily: "Georgia, serif",
              fontSize: "58px",
              fontWeight: 400,
              letterSpacing: "-2px",
              lineHeight: 1.08,
            }}
          >
            Weather, beautifully understood.
          </h1>
          <p style={{ margin: 0, color: "#c2cfca", fontSize: "20px" }}>
            Local conditions. Thoughtful insight.
          </p>
        </div>
      </div>
    ),
    size,
  );
}
