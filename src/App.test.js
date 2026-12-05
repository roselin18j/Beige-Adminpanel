import { render, screen } from "@testing-library/react";
import App from "./App";

jest.mock("./AxiosServices/apiCall", () => ({
  makeApiRequest: jest.fn().mockResolvedValue({ status: false }),
}));

test("shows the admin sign-in form", async () => {
  render(<App />);
  expect(await screen.findByPlaceholderText("Enter your password")).toBeInTheDocument();
});
