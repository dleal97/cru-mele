import { render, screen } from "@testing-library/react";
import HomePage from "./page";

describe("HomePage", () => {
  it("muestra el nombre del asistente y del club", () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { level: 1, name: "Melé" })).toBeInTheDocument();
    expect(screen.getByText("Asistente del CD Córdoba Rugby Unión")).toBeInTheDocument();
  });
});
