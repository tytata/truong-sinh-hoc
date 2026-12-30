import { render, screen } from "@testing-library/react";
import axios from "axios";
import PublicActivities from "./PublicActivities";

jest.mock("../components/Navbar", () => () => null);
jest.mock("react-router-dom", () => ({
  Link: ({ to, children }) => {
    const React = require("react");
    return React.createElement("a", { href: to }, children);
  },
}), { virtual: true });
jest.mock("axios", () => ({
  get: jest.fn(),
}));

describe("PublicActivities", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test("shows the registration classes in a colored section header without changing class details", async () => {
    axios.get
      .mockResolvedValueOnce({
        data: [{
          id: 12,
          title: "Lớp thiền công khai",
          academicLevel: 2,
          date_start: "2026-07-01",
          date_end: "2026-08-01",
          time_start: "19:00",
          time_end: "20:00",
        }],
      })
      .mockResolvedValueOnce({
        data: [],
      });

    render(<PublicActivities />);

    const sectionTitle = await screen.findByRole("heading", {
      name: "Lớp đang nhận đăng ký",
    });
    const header = sectionTitle.closest("header");
    expect(header).toHaveStyle({
      backgroundColor: "rgb(25, 118, 210)",
      color: "rgb(255, 255, 255)",
    });
    expect(await screen.findByText("Lớp thiền công khai")).toBeInTheDocument();
    expect(screen.getByText("Cấp 2")).toBeInTheDocument();
    expect(screen.getByText("2026-07-01–2026-08-01 · 19:00–20:00"))
      .toBeInTheDocument();
    expect(screen.getByRole("link", { name: "đăng ký thành viên" }))
      .toHaveAttribute("href", "/register");
  });
});
