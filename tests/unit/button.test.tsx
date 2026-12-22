// @vitest-environment jsdom
import { it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "../../components/ui/button";
it("preserves accessible link semantics", () => {
  render(
    <Button asChild>
      <a href="/games">Browse</a>
    </Button>,
  );
  expect(
    screen.getByRole("link", { name: "Browse" }).getAttribute("href"),
  ).toBe("/games");
});
