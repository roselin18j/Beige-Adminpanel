import { fireEvent, render, screen } from "@testing-library/react";
import App from "./App";

jest.mock("./AxiosServices/apiCall", () => ({
  makeApiRequest: jest.fn().mockResolvedValue({ status: false }),
}));

test("shows the admin sign-in form", async () => {
  render(<App />);
  expect(await screen.findByPlaceholderText("Enter your password")).toBeInTheDocument();
});

test("asks for the authenticator before opening the dashboard", async () => {
  const { makeApiRequest } = require("./AxiosServices/apiCall");
  makeApiRequest.mockImplementation(async ({ url }) => {
    if (url === "admin-login") return { status: true, verification: { token: "test-challenge", stage: "authenticator" } };
    return { status: false };
  });
  render(<App />);
  const password = await screen.findByPlaceholderText("Enter your password");
  fireEvent.change(screen.getByRole("textbox", { name: "Email" }), { target: { value: "staff@example.test" } });
  fireEvent.change(password, { target: { value: "demo-test-password" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));

  expect(await screen.findByLabelText("Authenticator or recovery code")).toBeInTheDocument();
  expect(screen.queryByText("Dashboard")).toBeNull();
});
