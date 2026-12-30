import { describe, expect, it } from "vitest";
import { parseWhatsAppChatExport } from "./whatsapp.js";

describe("parseWhatsAppChatExport", () => {
  it("groups multi-line iOS and Android WhatsApp messages by sender and extracts only game scores", () => {
    const transcript = [
      "24/11/2026, 08:00 - Messages and calls are end-to-end encrypted.",
      "24/11/2026, 08:01 - Mom: Good morning everyone!",
      "24/11/2026, 08:02 - Mom: Wordle 1,245 4/6",
      "",
      "⬛⬛🟨⬛⬛",
      "⬛🟩⬛🟨⬛",
      "🟩🟩🟩⬛⬛",
      "🟩🟩🟩🟩🟩",
      "\u200e[24/11/2026, 08:15:10\u202fAM] Sam: Wordle 1,245 3/6",
      "",
      "⬛🟨⬛⬛⬛",
      "🟩🟩⬛🟨⬛",
      "🟩🟩🟩🟩🟩",
      "[24/11/2026, 08:16:00] Sam: Connections",
      "Puzzle #523",
      "🟨🟨🟨🟨",
      "🟩🟩🟩🟩",
      "🟦🟦🟦🟦",
      "🟪🟪🟪🟪",
      "24/11/2026, 08:20 - +44 7700 900123: Nice one!",
      "24/11/2026, 09:00 - Sam: Check out this link: https://example.com",
      "24/11/2026, 09:05 - Sam: Wordle 1,245 3/6",
      "",
      "⬛🟨⬛⬛⬛",
      "🟩🟩⬛🟨⬛",
      "🟩🟩🟩🟩🟩",
    ].join("\n");

    const parsed = parseWhatsAppChatExport(transcript);
    expect(parsed.totalMessages).toBe(7);
    expect(parsed.senders).toHaveLength(2);

    const sam = parsed.senders[0]!;
    expect(sam.sender).toBe("Sam");
    expect(sam.scoreCount).toBe(2);
    expect(sam.messageCount).toBe(2);
    expect(sam.gameCounts).toEqual({ wordle: 1, connections: 1 });
    expect(sam.earliestDate).toBe("2024-11-15");
    expect(sam.latestDate).toBe("2024-11-15");
    expect(sam.rawBodies).toHaveLength(2);

    const mom = parsed.senders[1]!;
    expect(mom.sender).toBe("Mom");
    expect(mom.scoreCount).toBe(1);
    expect(mom.gameCounts).toEqual({ wordle: 1 });
  });

  it("supports US 12h AM/PM timestamps, edited suffixes, and multi-tier Pips messages", () => {
    const transcript = [
      "11/18/26, 7:05\u202fAM - Alex: Pips #92 Easy 🟢 0:21 <This message was edited>",
      "11/18/26, 7:12\u202fAM - Alex: Pips #92 Medium 🟡 0:35",
    ].join("\n");

    const parsed = parseWhatsAppChatExport(transcript);
    expect(parsed.senders).toHaveLength(1);
    expect(parsed.senders[0]?.sender).toBe("Alex");
    expect(parsed.senders[0]?.scoreCount).toBe(2);
    expect(parsed.senders[0]?.rawBodies).toHaveLength(2);
  });
});
