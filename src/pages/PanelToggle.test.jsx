import { useState } from "react";
import { render, fireEvent } from "@testing-library/react";
import PanelToggle from "./PanelToggle.jsx";

function Harness({ alert }) {
  const [open, setOpen] = useState(false);
  return <div data-testid="layout" className={open ? "panel-open" : ""}><PanelToggle open={open} setOpen={setOpen} alert={alert} /></div>;
}

test("opens and closes the drawer: button, backdrop, Escape", () => {
  const { getByRole, getByTestId, container } = render(<Harness alert />);
  const button = getByRole("button", { name: /Actions\s*\(your turn to act\)/ });
  expect(button).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(button);
  expect(getByTestId("layout")).toHaveClass("panel-open");
  expect(button).toHaveAttribute("aria-expanded", "true");
  fireEvent.click(container.querySelector(".panel-backdrop"));
  expect(getByTestId("layout")).not.toHaveClass("panel-open");
  fireEvent.click(button);
  fireEvent.keyDown(window, { key: "Escape" });
  expect(getByTestId("layout")).not.toHaveClass("panel-open");
});
