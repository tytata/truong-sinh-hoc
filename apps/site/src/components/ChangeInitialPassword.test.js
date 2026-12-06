import axios from "axios";
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import ChangeInitialPassword from "./ChangeInitialPassword";

jest.mock("axios", () => ({
  __esModule: true,
  default: { post: jest.fn() },
}));
jest.mock(
  "react-router-dom",
  () => ({
    Navigate: () => null,
    useNavigate: () => jest.fn(),
  }),
  { virtual: true },
);

describe("ChangeInitialPassword", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("authToken", "bootstrap-jwt");
    localStorage.setItem("mustChangePassword", "true");
    jest.spyOn(window, "alert").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("does not submit when the new passwords do not match", () => {
    render(<ChangeInitialPassword />);

    fireEvent.change(screen.getByLabelText(/^Mật khẩu mới/), {
      target: { value: "new-password-1" },
    });
    fireEvent.change(screen.getByLabelText(/^Nhập lại mật khẩu mới/), {
      target: { value: "new-password-2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Đổi mật khẩu" }));

    expect(screen.getByText("Hai mật khẩu không khớp.")).toBeInTheDocument();
    expect(axios.post).not.toHaveBeenCalled();
  });

  test("changes the initial password and clears the old session", async () => {
    axios.post.mockResolvedValue({ data: {} });
    render(<ChangeInitialPassword />);

    fireEvent.change(screen.getByLabelText(/^Mật khẩu mới/), {
      target: { value: "new-password-123" },
    });
    fireEvent.change(screen.getByLabelText(/^Nhập lại mật khẩu mới/), {
      target: { value: "new-password-123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Đổi mật khẩu" }));

    await waitFor(() =>
      expect(localStorage.getItem("authToken")).toBeNull(),
    );
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringMatching(/\/auth\/change-initial-password$/),
      {
        newPassword: "new-password-123",
        confirmPassword: "new-password-123",
      },
      { headers: { Authorization: "Bearer bootstrap-jwt" } },
    );
    expect(localStorage.getItem("mustChangePassword")).toBeNull();
  });
});
