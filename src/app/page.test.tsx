import { render, screen } from "@testing-library/react";
import HomePage from "./page";

describe("HomePage", () => {
  it("muestra el asistente, el club y el aviso de datos ficticios", () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { level: 1, name: "Melé" })).toBeInTheDocument();
    expect(screen.getByText("Asistente del CD Córdoba Rugby Unión")).toBeInTheDocument();
    expect(screen.getByText("Datos ficticios")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Escribe tu pregunta" })).toBeInTheDocument();
  });
});
