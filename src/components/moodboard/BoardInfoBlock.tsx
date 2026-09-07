import type { ProjectInfo } from "@/lib/moodboard";
import {
  INFO_BAND,
  INFO_CARD_WIDTH,
  INFO_COLUMN,
  fontById,
  type BoardSettings,
} from "@/lib/board-presets";

export type BoardNote = { index: number; note: string; category: string };

type Props = {
  info: ProjectInfo;
  settings: BoardSettings;
  width: number;
  height: number;
  selected?: boolean;
  /** numbered notes rendered as a legend when notesDisplay === "legend" */
  notes?: BoardNote[];
  onPointerDown?: ((e: React.PointerEvent) => void) | undefined;
};

function frame(settings: BoardSettings, width: number, height: number): React.CSSProperties {
  switch (settings.infoPlacement) {
    case "top":
      return { left: 0, top: 0, width, height: INFO_BAND };
    case "bottom":
      return { left: 0, top: height - INFO_BAND, width, height: INFO_BAND };
    case "left":
      return { left: 0, top: 0, width: INFO_COLUMN, height };
    case "right":
      return { left: width - INFO_COLUMN, top: 0, width: INFO_COLUMN, height };
    default:
      return { left: settings.infoX, top: settings.infoY, width: INFO_CARD_WIDTH };
  }
}

export function BoardInfoBlock({
  info,
  settings,
  width,
  height,
  selected,
  notes = [],
  onPointerDown,
}: Props) {
  if (settings.infoPlacement === "none") return null;

  const font = fontById(settings.fontId);
  const floating = settings.infoPlacement === "free";
  const band = settings.infoPlacement === "top" || settings.infoPlacement === "bottom";
  const caps = settings.fontId === "bebas";

  return (
    <div
      onPointerDown={onPointerDown}
      style={{
        position: "absolute",
        zIndex: 9999,
        fontFamily: font.stack,
        backgroundColor: floating ? "rgba(255,255,255,0.92)" : "#ffffff",
        color: "#2b2118",
        border: floating ? "1px solid #e6dfd4" : "none",
        borderRadius: floating ? 14 : 0,
        boxShadow: floating ? "0 18px 40px -22px rgba(43,33,24,.45)" : "none",
        borderTop: settings.infoPlacement === "bottom" ? "1px solid #e6dfd4" : undefined,
        borderBottom: settings.infoPlacement === "top" ? "1px solid #e6dfd4" : undefined,
        borderRight: settings.infoPlacement === "left" ? "1px solid #e6dfd4" : undefined,
        borderLeft: settings.infoPlacement === "right" ? "1px solid #e6dfd4" : undefined,
        outline: selected ? "2px solid #8b7355" : undefined,
        cursor: floating ? "move" : "default",
        padding: floating ? 22 : band ? "26px 44px" : 32,
        display: "flex",
        flexDirection: band ? "row" : "column",
        alignItems: band ? "flex-end" : "flex-start",
        justifyContent: band ? "space-between" : "flex-start",
        gap: band ? 32 : 14,
        ...frame(settings, width, height),
      }}
    >
      <div style={{ minWidth: 0, maxWidth: band ? "58%" : "100%" }}>
        <h2
          style={{
            fontFamily: font.stack,
            fontSize: band ? 40 : 28,
            lineHeight: 1.05,
            fontWeight: caps ? 400 : 700,
            letterSpacing: caps ? "0.02em" : "-0.02em",
            textTransform: caps ? "uppercase" : "none",
            margin: 0,
          }}
        >
          {info.name || "Untitled Moodboard"}
        </h2>
        {info.description && (
          <p
            style={{
              margin: "10px 0 0",
              fontSize: 13,
              lineHeight: 1.55,
              color: "#6b5d4d",
              maxWidth: 520,
            }}
          >
            {info.description}
          </p>
        )}
      </div>

      {notes.length > 0 && (
        <div
          data-note
          style={{
            display: "grid",
            gridTemplateColumns: band ? "repeat(2, minmax(0, 1fr))" : "1fr",
            gap: band ? "6px 24px" : 8,
            flex: band ? 1 : undefined,
            minWidth: 0,
            maxHeight: band ? 118 : undefined,
            overflow: "hidden",
            overflowWrap: "anywhere",
            fontSize: 10.5,
            lineHeight: 1.45,
            color: "#6b5d4d",
          }}
        >
          {notes.map((n) => (
            <div key={n.index} style={{ display: "flex", gap: 8, minWidth: 0 }}>
              <span
                style={{
                  flexShrink: 0,
                  width: 16,
                  height: 16,
                  borderRadius: 999,
                  border: "1px solid #d8cfc1",
                  color: "#2b2118",
                  fontSize: 9,
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {n.index}
              </span>
              <span
                style={{
                  display: "block",
                  minWidth: 0,
                  overflowWrap: "anywhere",
                  whiteSpace: "pre-wrap",
                }}
              >
                {n.category && (
                  <span
                    style={{
                      textTransform: "uppercase",
                      letterSpacing: "0.12em",
                      fontSize: 8.5,
                      color: "#a2957f",
                      marginRight: 6,
                    }}
                  >
                    {n.category}
                  </span>
                )}
                <span style={{ color: "#2b2118" }}>{n.note}</span>
              </span>
            </div>
          ))}
        </div>
      )}



      <div
        style={{
          display: "flex",
          flexDirection: band ? "row" : "column",
          gap: band ? 34 : 12,
          fontSize: 11,
          color: "#6b5d4d",
        }}
      >
        {[
          ["Created by", [info.userName, info.userRole].filter(Boolean).join(" · ")],
          ["Collaborators", info.collaborators],
        ]
          .filter(([, value]) => Boolean(value))
          .map(([label, value]) => (
            <div key={label}>
              <div
                style={{
                  textTransform: "uppercase",
                  letterSpacing: "0.14em",
                  fontSize: 9,
                  color: "#a2957f",
                  marginBottom: 4,
                }}
              >
                {label}
              </div>
              <div style={{ color: "#2b2118", fontWeight: 500 }}>{value}</div>
            </div>
          ))}
      </div>
    </div>
  );
}
