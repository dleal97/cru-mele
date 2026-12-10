import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ChatApiResponse } from "@/lib/chat-contract";
import { Chat } from "./Chat";
import { ChatRequestError, type SendChat } from "./chat-client";
import { SUGGESTED_QUESTIONS } from "./Suggestions";

const answer: ChatApiResponse = {
  answer: "La escuela sub-12 entrena los viernes y sábados.",
  sources: [{ slug: "escuela", title: "Escuela de rugby" }],
  toolUses: [{ name: "get_training_schedule", label: "Horario de la escuela sub-12" }],
  confidence: "alta",
};

/** Envío controlable: la promesa se resuelve cuando el test decide. */
function deferredSend() {
  let resolve!: (value: ChatApiResponse) => void;
  let reject!: (error: Error) => void;
  const send = vi.fn<SendChat>(
    () =>
      new Promise((res, rej) => {
        resolve = res;
        reject = rej;
      }),
  );
  return { send, resolve: (v: ChatApiResponse) => resolve(v), reject: (e: Error) => reject(e) };
}

describe("Chat", () => {
  it("escenario 1: muestra el saludo y las cuatro sugerencias", () => {
    render(<Chat send={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "¡Hola! Soy Melé." })).toBeInTheDocument();
    for (const question of SUGGESTED_QUESTIONS) {
      expect(screen.getByRole("button", { name: question })).toBeInTheDocument();
    }
  });

  it("escenario 2: envía una sugerencia y muestra la respuesta con fuentes y datos", async () => {
    const user = userEvent.setup();
    const { send, resolve } = deferredSend();
    render(<Chat send={send} />);

    await user.click(screen.getByRole("button", { name: SUGGESTED_QUESTIONS[1] }));

    expect(screen.getByText(SUGGESTED_QUESTIONS[1])).toBeInTheDocument();
    expect(screen.getByText("Melé está pensando…")).toBeInTheDocument();
    expect(send).toHaveBeenCalledWith({ message: SUGGESTED_QUESTIONS[1], history: [] });

    resolve(answer);

    expect(await screen.findByText(answer.answer)).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Fuentes" })).toHaveTextContent("Escuela de rugby");
    expect(screen.getByRole("list", { name: "Datos consultados" })).toHaveTextContent(
      "Horario de la escuela sub-12",
    );
    expect(screen.queryByText("Melé está pensando…")).not.toBeInTheDocument();
  });

  it("escenario 2: Enter envía con el historial y Mayús+Enter salta de línea", async () => {
    const user = userEvent.setup();
    const send = vi.fn<SendChat>().mockResolvedValue(answer);
    render(<Chat send={send} />);
    const input = screen.getByRole("textbox", { name: "Escribe tu pregunta" });

    await user.type(input, "Primera{Shift>}{Enter}{/Shift}línea");
    expect(input).toHaveValue("Primera\nlínea");
    await user.keyboard("{Enter}");
    await screen.findByText(answer.answer);

    await user.type(input, "Segunda{Enter}");

    await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
    expect(send).toHaveBeenLastCalledWith({
      message: "Segunda",
      history: [
        { role: "user", content: "Primera\nlínea" },
        { role: "assistant", content: answer.answer },
      ],
    });
    expect(input).toHaveValue("");
  });

  it("escenario 3: no envía con el campo vacío ni mientras espera", async () => {
    const user = userEvent.setup();
    const { send } = deferredSend();
    render(<Chat send={send} />);
    const input = screen.getByRole("textbox", { name: "Escribe tu pregunta" });
    const button = screen.getByRole("button", { name: "Enviar" });

    expect(button).toBeDisabled();
    await user.type(input, "   {Enter}");
    expect(send).not.toHaveBeenCalled();

    await user.clear(input);
    await user.type(input, "Hola{Enter}");
    await user.type(input, "Otra{Enter}");

    expect(send).toHaveBeenCalledTimes(1);
    expect(button).toBeDisabled();
  });

  it("escenario 4: muestra el error y reintenta la misma pregunta", async () => {
    const user = userEvent.setup();
    const send = vi
      .fn<SendChat>()
      .mockRejectedValueOnce(new ChatRequestError("El modelo no está disponible."))
      .mockResolvedValueOnce(answer);
    render(<Chat send={send} />);

    await user.click(screen.getByRole("button", { name: SUGGESTED_QUESTIONS[0] }));

    expect(await screen.findByRole("alert")).toHaveTextContent("El modelo no está disponible.");
    await user.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText(answer.answer)).toBeInTheDocument();
    expect(send).toHaveBeenCalledTimes(2);
    expect(send).toHaveBeenLastCalledWith({ message: SUGGESTED_QUESTIONS[0], history: [] });
    expect(screen.getAllByText(SUGGESTED_QUESTIONS[0])).toHaveLength(1);
  });
});
