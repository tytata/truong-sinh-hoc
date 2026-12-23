import axios from "axios";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import PasswordReset from "./PasswordReset";

jest.mock("axios", () => ({
  __esModule: true,
  default: { post: jest.fn() },
}));
jest.mock("../components/Navbar", () => () => null);
jest.mock(
  "react-router-dom",
  () => ({ Link: () => null }),
  { virtual: true },
);

describe("PasswordReset", () => {
  beforeEach(() => {
    axios.post.mockReset();
  });

  test("requests an email code and does not submit mismatched passwords", async () => {
    axios.post.mockResolvedValue({
      data: { message: "Nếu email thuộc tài khoản, mã xác minh sẽ được gửi." },
    });
    render(<PasswordReset />);

    fireEvent.change(screen.getByRole("textbox", { name: /^Email/ }), {
      target: { value: "member@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Gửi mã xác minh" }));

    await waitFor(() =>
      expect(axios.post).toHaveBeenCalledWith(
        expect.stringMatching(/\/auth\/password-reset\/request$/),
        { email: "member@example.com" },
      ),
    );
    await screen.findByText("Nếu email thuộc tài khoản, mã xác minh sẽ được gửi.");

    fireEvent.change(screen.getByRole("textbox", { name: /Mã xác minh trong email/ }), {
      target: { value: "123456" },
    });
    fireEvent.change(screen.getByLabelText(/Mật khẩu mới/), {
      target: { value: "new-password-123" },
    });
    fireEvent.change(screen.getByLabelText(/Nhập lại mật khẩu mới/), {
      target: { value: "different-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận đặt lại" }));

    expect(await screen.findByText("Hai mật khẩu không khớp.")).toBeInTheDocument();
    expect(axios.post).toHaveBeenCalledTimes(1);
  });
});
