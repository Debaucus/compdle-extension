import { formatUnlockCountdown, getGame, getGameUnlockRemainingMs } from "@compdle/games";
import { describe, expect, it, vi } from "vitest";
import { fetchDashboardSnapshot } from "./api.js";

describe("extension dashboard snapshot & UTC reset lock", () => {
  it("queries scores for localToday only and computes lock countdown for resetUtcHour games", async () => {
    const requestedUrls: string[] = [];

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      requestedUrls.push(url);

      if (url.endsWith("/v1/groups")) {
        return new Response(
          JSON.stringify({
            groups: [
              {
                id: "g1",
                name: "Family",
                inviteCode: "abc12345",
                gameSlugs: ["wordle", "krillion"],
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      if (url.endsWith("/v1/me/games")) {
        return new Response(JSON.stringify({ gameSlugs: ["fermi"] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }

      return new Response(
        JSON.stringify({
          scores: [
            {
              id: "s-wordle",
              gameSlug: "wordle",
              puzzleNumber: 1620,
              puzzleDate: "2026-11-25",
              score: 3,
              maxScore: 6,
              won: true,
              notation: "3:GGGGG",
              notationVersion: 1,
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });

    const snap = await fetchDashboardSnapshot(
      "https://api.compdle.com",
      "tok",
      "2026-11-25",
      false,
    );

    expect(requestedUrls).toEqual([
      "https://api.compdle.com/v1/groups",
      "https://api.compdle.com/v1/me/games",
      "https://api.compdle.com/v1/scores/me?date=2026-11-25",
    ]);
    expect(snap.todayScores.map((s) => s.gameSlug)).toEqual(["wordle"]);

    const beforeReset = Date.UTC(2026, 10, 25, 1, 45, 0);
    const krillion = getGame("krillion")!;
    const remaining = getGameUnlockRemainingMs(
      krillion.resetUtcHour,
      "2026-11-25",
      beforeReset,
    );
    expect(remaining).toBe(195 * 60_000);
    expect(formatUnlockCountdown(remaining)).toBe("3h 15m");
  });
});
