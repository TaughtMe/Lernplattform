import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LevelUpOffer } from "./level-up-offer";

function repository(ready: boolean) {
  return {
    load: vi.fn().mockResolvedValue({
      level: {
        id: "spelling",
        levelId: "kern-ck",
        since: "2026-12-23T08:00:00.000Z",
      },
      progress: { counted: 10, clean: ready ? 9 : 7, ready },
    }),
  };
}

describe("LevelUpOffer", () => {
  it("führt zum nächsten Schritt, sobald das Kind bereit ist", async () => {
    render(<LevelUpOffer subject="spelling" repository={repository(true)} />);
    expect(
      await screen.findByRole("link", { name: "Nächsten Schritt probieren" }),
    ).toHaveAttribute("href", "/lernen/startpunkt");
    expect(screen.getByText(/„tz oder z“/)).toBeInTheDocument();
  });

  it("zeigt sonst nichts, auch nicht bei einem Lesefehler", async () => {
    const store = repository(false);
    const { container, unmount } = render(
      <LevelUpOffer subject="spelling" repository={store} />,
    );
    await waitFor(() => expect(store.load).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
    unmount();
    const broken = { load: vi.fn().mockRejectedValue(new Error("zu")) };
    const second = render(<LevelUpOffer subject="math" repository={broken} />);
    await waitFor(() => expect(broken.load).toHaveBeenCalled());
    expect(second.container).toBeEmptyDOMElement();
  });
});
