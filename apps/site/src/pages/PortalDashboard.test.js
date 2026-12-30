import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import PortalDashboard from "./PortalDashboard";
import { portalRequest } from "../api/api";

const originalMatchMedia = window.matchMedia;
const originalConfirm = window.confirm;

jest.mock("../components/Navbar", () => () => null);
jest.mock("../api/api", () => ({
  portalRequest: jest.fn(),
}));

describe("PortalDashboard class status dialog", () => {
  let classData;

  beforeEach(() => {
    localStorage.setItem("user", JSON.stringify({ roleName: "admin" }));
    classData = [{
          id: 42,
          title: "Lớp kiểm thử",
          academicLevel: 1,
          date_start: `${new Date().getFullYear()}-10-01`,
          date_end: `${new Date().getFullYear()}-12-01`,
          time_start: "19:00:00",
          time_end: "21:00:00",
          active: true,
          status: "published",
          registration_start: "2026-01-01T17:00:00.000Z",
          registration_end: "2026-01-20T16:59:59.000Z",
          instructorIds: [],
        }];
    portalRequest.mockImplementation((method, path, data) => {
      if (path === "/classes" && method === "get") {
        return Promise.resolve(classData);
      }
      if (path === "/classes" && method === "post") {
        const createdClass = { ...data, id: 43 };
        classData = [...classData, createdClass];
        return Promise.resolve(createdClass);
      }
      return Promise.resolve([]);
    });
  });

  afterEach(() => {
    if (originalMatchMedia) {
      window.matchMedia = originalMatchMedia;
    } else {
      delete window.matchMedia;
    }
    window.confirm = originalConfirm;
    localStorage.clear();
    jest.clearAllMocks();
  });

  test("selects a status and requires a reason before submitting", async () => {
    render(<PortalDashboard />);

    await screen.findByText("Lớp kiểm thử");
    fireEvent.click(await screen.findByRole("tab", { name: "Quản lý lớp" }));
    fireEvent.click(await screen.findByRole("button", { name: "Trạng thái" }));

    const dialog = screen.getByRole("dialog");
    const confirmButton = within(dialog).getByRole("button", {
      name: "Xác nhận chuyển trạng thái",
    });

    expect(confirmButton).toBeDisabled();

    const statusSelect = within(dialog).getByRole("combobox", {
      name: "Trạng thái mới",
    });
    fireEvent.mouseDown(statusSelect);
    fireEvent.click(await screen.findByRole("option", { name: "Đang diễn ra" }));
    expect(confirmButton).toBeDisabled();

    fireEvent.change(
      within(dialog).getByRole("textbox", { name: "Lý do chuyển trạng thái" }),
      { target: { value: "Đồng bộ thủ công" } },
    );
    expect(confirmButton).toBeEnabled();
    fireEvent.click(confirmButton);
    await waitFor(() => {
      expect(portalRequest).toHaveBeenCalledWith(
        "post",
        "/classes/42/status",
        { status: "in_progress", reason: "Đồng bộ thủ công" },
      );
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  test("confirms before returning a student to level zero", async () => {
    let users = [{
      id: 501,
      fullName: "Học viên thử",
      phoneNumber: "0900000000",
      roleName: "student",
      studentLevel: 3,
      blocked: false,
    }];
    portalRequest.mockImplementation((method, path, data) => {
      if (path === "/classes" && method === "get") return Promise.resolve(classData);
      if (path === "/users" && method === "get") return Promise.resolve(users);
      if (path === "/users/501/role" && method === "put") {
        users = [{ ...users[0], ...data }];
        return Promise.resolve(users[0]);
      }
      return Promise.resolve([]);
    });
    window.confirm = jest.fn()
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);

    render(<PortalDashboard />);
    fireEvent.click(await screen.findByRole("tab", { name: "Người dùng" }));
    const demoteButton = await screen.findByRole("button", { name: "Đưa về cấp 0" });

    fireEvent.click(demoteButton);
    expect(portalRequest).not.toHaveBeenCalledWith(
      "put",
      "/users/501/role",
      expect.anything(),
    );

    fireEvent.click(demoteButton);
    await waitFor(() => {
      expect(portalRequest).toHaveBeenCalledWith(
        "put",
        "/users/501/role",
        { roleName: "user", studentLevel: null },
      );
    });
    expect(await screen.findByText("Đã đưa học viên về thành viên thường (cấp 0)."))
      .toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Đưa về cấp 0" }))
        .not.toBeInTheDocument();
    });
  });

  test("shows only pending promotion requests and removes a reviewed request", async () => {
    let promotionRecords = [
      {
        id: 601,
        student: { id: 60, fullName: "Học viên chờ xét", roleName: "student", studentLevel: 2 },
        fromLevel: 2,
        requestedLevel: 3,
        attendanceCount: 8,
        status: "pending",
        requestedBy: { fullName: "Giảng huấn" },
      },
      {
        id: 602,
        student: { id: 61, fullName: "Học viên đã duyệt", roleName: "student", studentLevel: 2 },
        fromLevel: 1,
        requestedLevel: 2,
        attendanceCount: 5,
        status: "approved",
      },
      {
        id: 603,
        student: { id: 62, fullName: "Học viên bị từ chối", roleName: "student", studentLevel: 1 },
        fromLevel: 0,
        requestedLevel: 1,
        attendanceCount: 2,
        status: "rejected",
      },
    ];
    portalRequest.mockImplementation((method, path, data) => {
      if (path === "/classes" && method === "get") return Promise.resolve(classData);
      if (path === "/promotions" && method === "get") return Promise.resolve(promotionRecords);
      if (path === "/promotions/601/review" && method === "put") {
        promotionRecords = promotionRecords.map((item) =>
          item.id === 601 ? { ...item, status: data.status } : item,
        );
        return Promise.resolve({ id: 601, status: data.status });
      }
      return Promise.resolve([]);
    });

    render(<PortalDashboard />);
    fireEvent.click(await screen.findByRole("tab", { name: "Xét lên cấp" }));

    expect(await screen.findByText("Học viên chờ xét")).toBeInTheDocument();
    expect(screen.queryByText("Học viên đã duyệt")).not.toBeInTheDocument();
    expect(screen.queryByText("Học viên bị từ chối")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Duyệt lên cấp" }));
    await waitFor(() => {
      expect(portalRequest).toHaveBeenCalledWith(
        "put",
        "/promotions/601/review",
        { status: "approved" },
      );
    });
    await waitFor(() => {
      expect(screen.queryByText("Học viên chờ xét")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Không có đề nghị lên cấp đang chờ.")).toBeInTheDocument();
  });

  test("formats class dates and registration deadlines in UTC+7", async () => {
    render(<PortalDashboard />);

    await screen.findByText("Lớp kiểm thử");
    expect(screen.getByText(
      `Cấp 1 · 01/10/${new Date().getFullYear()} – 01/12/${new Date().getFullYear()}`,
    )).toBeInTheDocument();

    fireEvent.click(await screen.findByRole("tab", { name: "Quản lý lớp" }));
    expect(screen.getByRole("columnheader", { name: "Hạn cuối đăng ký đến" })).toBeInTheDocument();
    expect(await screen.findByText("23:59 20/01/2026", { exact: true })).toBeInTheDocument();
    expect(screen.getByText("01/10/2026 – 01/12/2026")).toBeInTheDocument();
  });

  test("shows completed status and hides Zoom access for approved students", async () => {
    localStorage.setItem("user", JSON.stringify({ roleName: "student" }));
    classData = [{
      ...classData[0],
      active: false,
      status: "completed",
      enrollmentStatus: "approved",
    }];

    render(<PortalDashboard />);

    expect(await screen.findByText("Lớp kiểm thử")).toBeInTheDocument();
    expect(screen.getByText(/Hoàn tất/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lớp đã hoàn tất" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Xem thông tin Zoom" })).not.toBeInTheDocument();
  });

  test("keeps Zoom access for approved students while class is in progress", async () => {
    localStorage.setItem("user", JSON.stringify({ roleName: "student" }));
    classData = [{
      ...classData[0],
      active: false,
      status: "in_progress",
      enrollmentStatus: "approved",
    }];

    render(<PortalDashboard />);

    expect(await screen.findByRole("button", { name: "Xem thông tin Zoom" })).toBeEnabled();
    expect(screen.getByText(/Đang diễn ra/)).toBeInTheDocument();
  });

  test("converts edited registration time between UTC+7 input and UTC API value", async () => {
    render(<PortalDashboard />);

    fireEvent.click(await screen.findByRole("tab", { name: "Quản lý lớp" }));
    fireEvent.click(await screen.findByRole("button", { name: "Sửa" }));

    expect(screen.queryByLabelText("Bắt đầu đăng ký")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Kết thúc đăng ký")).toHaveValue("2026-01-20T23:59:59.000");
    fireEvent.click(screen.getByRole("button", { name: "Lưu lớp" }));

    await waitFor(() => {
      expect(portalRequest).toHaveBeenCalledWith(
        "put",
        "/classes/42",
        expect.objectContaining({
          registration_end: "2026-01-20T16:59:59.000Z",
        }),
      );
    });
    const updateRequest = portalRequest.mock.calls.find(
      ([method, path]) => method === "put" && path === "/classes/42",
    );
    expect(updateRequest[2]).not.toHaveProperty("registration_start");
  });

  test("shows a newly created draft and keeps the dialog open when saving fails", async () => {
    render(<PortalDashboard />);

    fireEvent.click(await screen.findByRole("tab", { name: "Quản lý lớp" }));
    fireEvent.click(screen.getByRole("button", { name: "Tạo lớp mới" }));
    expect(screen.queryByLabelText("Bắt đầu đăng ký")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Tên lớp"), {
      target: { value: "Bản nháp năm 2028" },
    });
    fireEvent.change(screen.getByLabelText("Ngày bắt đầu"), {
      target: { value: "2028-04-15" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu nháp" }));

    await waitFor(() => {
      expect(screen.getByRole("combobox", { name: "Năm" })).toHaveTextContent("2028");
      expect(screen.getByText("Bản nháp năm 2028")).toBeInTheDocument();
    });
    const createRequest = portalRequest.mock.calls.find(
      ([method, path]) => method === "post" && path === "/classes",
    );
    expect(createRequest[2]).not.toHaveProperty("registration_start");

    portalRequest.mockImplementation((method, path) => {
      if (path === "/classes" && method === "get") return Promise.resolve(classData);
      if (path === "/classes" && method === "post") return Promise.reject(new Error("Không lưu được lớp."));
      return Promise.resolve([]);
    });
    fireEvent.click(screen.getByRole("button", { name: "Tạo lớp mới" }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu nháp" }));

    expect(await screen.findByText("Không lưu được lớp.")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  test("uses one announcement tab and submits an optional expiry in UTC+7", async () => {
    render(<PortalDashboard />);

    fireEvent.click(await screen.findByRole("tab", { name: "Quản lý thông báo" }));
    expect(screen.queryByRole("tab", { name: "Soạn thông báo" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Soạn thông báo" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Giới hạn cấp học (không bắt buộc)")).toBeInTheDocument();
    expect(screen.getByText(
      'Khoảng cấp được chọn dùng để lọc người nhận. Chọn "Không giới hạn" nếu không cần giới hạn cấp học.',
    )).toBeInTheDocument();
    const minimumLevelField = screen.getByLabelText("Cấp học từ")
      .closest(".MuiFormControl-root");
    const maximumLevelField = screen.getByLabelText("Cấp học đến")
      .closest(".MuiFormControl-root");
    expect(minimumLevelField).toHaveClass("MuiFormControl-fullWidth");
    expect(maximumLevelField).toHaveClass("MuiFormControl-fullWidth");
    fireEvent.change(screen.getByLabelText("Tiêu đề"), {
      target: { value: "Thông báo thử" },
    });
    fireEvent.change(screen.getByLabelText("Nội dung"), {
      target: { value: "Nội dung thử" },
    });
    fireEvent.change(screen.getByLabelText("Hạn hết hạn (không bắt buộc)"), {
      target: { value: "2099-06-01T23:59" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Phát hành" }));

    await waitFor(() => {
      expect(portalRequest).toHaveBeenCalledWith(
        "post",
        "/announcements",
        expect.objectContaining({
          expiresAt: "2099-06-01T16:59:00.000Z",
        }),
      );
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  test("keeps announcement dialog open when creation fails", async () => {
    portalRequest.mockImplementation((method, path) => {
      if (path === "/classes" && method === "get") return Promise.resolve(classData);
      if (path === "/announcements" && method === "post") {
        return Promise.reject(new Error("Không tạo được thông báo."));
      }
      return Promise.resolve([]);
    });

    render(<PortalDashboard />);

    fireEvent.click(await screen.findByRole("tab", { name: "Quản lý thông báo" }));
    fireEvent.click(screen.getByRole("button", { name: "Soạn thông báo" }));
    fireEvent.change(screen.getByLabelText("Tiêu đề"), {
      target: { value: "Thông báo lỗi" },
    });
    fireEvent.change(screen.getByLabelText("Nội dung"), {
      target: { value: "Nội dung" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Phát hành" }));

    expect(await screen.findByText("Không tạo được thông báo.")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  test("lists and withdraws a published announcement", async () => {
    let managedAnnouncements = [{
      id: 71,
      title: "Thông báo cần gỡ",
      audienceRole: "all",
      status: "published",
      publishedAt: "2026-12-30T03:00:00.000Z",
      expiresAt: null,
    }];
    portalRequest.mockImplementation((method, path) => {
      if (path === "/classes" && method === "get") return Promise.resolve(classData);
      if (path === "/announcements/manage" && method === "get") {
        return Promise.resolve(managedAnnouncements);
      }
      if (path === "/announcements/71/withdraw" && method === "post") {
        managedAnnouncements = [{
          ...managedAnnouncements[0],
          publishedAt: null,
          withdrawnAt: "2026-12-30T04:00:00.000Z",
          status: "withdrawn",
        }];
        return Promise.resolve({ id: 71, status: "withdrawn" });
      }
      return Promise.resolve([]);
    });

    render(<PortalDashboard />);
    fireEvent.click(await screen.findByRole("tab", { name: "Quản lý thông báo" }));
    expect(screen.queryByRole("tab", { name: "Soạn thông báo" })).not.toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Hạn hết hạn" })).toBeInTheDocument();
    expect(await screen.findByText("Thông báo cần gỡ")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Gỡ công bố" }));

    await waitFor(() => {
      expect(portalRequest).toHaveBeenCalledWith(
        "post",
        "/announcements/71/withdraw",
        {},
      );
    });
    expect(await screen.findByRole("cell", { name: "Đã gỡ" })).toBeInTheDocument();
  });

  test("colors managed announcement rows according to their status", async () => {
    portalRequest.mockImplementation((method, path) => {
      if (path === "/classes" && method === "get") return Promise.resolve(classData);
      if (path === "/announcements/manage" && method === "get") {
        return Promise.resolve(["draft", "published", "expired", "withdrawn"].map((status, index) => ({
          id: index + 90,
          title: `Thông báo ${status}`,
          audienceRole: "all",
          status,
          publishedAt: null,
          expiresAt: null,
        })));
      }
      return Promise.resolve([]);
    });

    render(<PortalDashboard />);
    fireEvent.click(await screen.findByRole("tab", { name: "Quản lý thông báo" }));
    await screen.findByText("Thông báo draft");

    const statusRow = (label) => screen.getByText(label).closest("tr");
    expect(statusRow("Nháp")).toHaveStyle({ backgroundColor: "#ffffff" });
    expect(statusRow("Đang phát hành")).toHaveStyle({ backgroundColor: "#e8f5e9" });
    expect(statusRow("Đã hết hạn")).toHaveStyle({ backgroundColor: "#eeeeee" });
    expect(statusRow("Đã gỡ")).toHaveStyle({ backgroundColor: "#eeeeee" });
  });

  test("colors managed announcement cards according to their status", async () => {
    window.matchMedia = jest.fn().mockImplementation(() => ({
      matches: true,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    }));
    portalRequest.mockImplementation((method, path) => {
      if (path === "/classes" && method === "get") return Promise.resolve(classData);
      if (path === "/announcements/manage" && method === "get") {
        return Promise.resolve(["draft", "published", "expired", "withdrawn"].map((status, index) => ({
          id: index + 100,
          title: `Thông báo ${status}`,
          audienceRole: "all",
          status,
          publishedAt: null,
          expiresAt: null,
        })));
      }
      return Promise.resolve([]);
    });

    render(<PortalDashboard />);
    fireEvent.click(await screen.findByRole("tab", { name: "Quản lý thông báo" }));
    await screen.findByText("Thông báo draft");

    const statusCard = (status) => screen.getByText(`Thông báo ${status}`).closest(".MuiCard-root");
    expect(statusCard("draft")).toHaveStyle({ backgroundColor: "#ffffff" });
    expect(statusCard("published")).toHaveStyle({ backgroundColor: "#e8f5e9" });
    expect(statusCard("expired")).toHaveStyle({ backgroundColor: "#eeeeee" });
    expect(statusCard("withdrawn")).toHaveStyle({ backgroundColor: "#eeeeee" });
  });

  test("prefills and saves all fields when editing a published announcement", async () => {
    let managedAnnouncements = [{
      id: 72,
      title: "Thông báo cũ",
      body: "Nội dung cũ",
      audienceRole: "student",
      minimumLevel: 1,
      maximumLevel: 2,
      isPublic: false,
      class: { id: 42, title: "Lớp kiểm thử" },
      status: "published",
      publishedAt: "2026-12-30T03:00:00.000Z",
      expiresAt: "2099-06-01T16:59:00.000Z",
    }];
    portalRequest.mockImplementation((method, path, data) => {
      if (path === "/classes" && method === "get") return Promise.resolve(classData);
      if (path === "/announcements/manage" && method === "get") {
        return Promise.resolve(managedAnnouncements);
      }
      if (path === "/announcements/72" && method === "put") {
        managedAnnouncements = [{
          ...managedAnnouncements[0],
          title: data.title,
          body: data.body,
          expiresAt: data.expiresAt,
        }];
        return Promise.resolve({ id: 72, ...data, status: "published" });
      }
      return Promise.resolve([]);
    });

    render(<PortalDashboard />);
    fireEvent.click(await screen.findByRole("tab", { name: "Quản lý thông báo" }));
    fireEvent.click(await screen.findByRole("button", { name: "Chỉnh sửa" }));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText("Tiêu đề")).toHaveValue("Thông báo cũ");
    expect(screen.getByLabelText("Nội dung")).toHaveValue("Nội dung cũ");
    expect(screen.getByLabelText("Hạn hết hạn (không bắt buộc)"))
      .toHaveValue("2099-06-01T23:59");
    fireEvent.change(screen.getByLabelText("Tiêu đề"), {
      target: { value: "Thông báo đã sửa" },
    });
    fireEvent.change(screen.getByLabelText("Nội dung"), {
      target: { value: "Nội dung mới" },
    });
    fireEvent.change(screen.getByLabelText("Hạn hết hạn (không bắt buộc)"), {
      target: { value: "2099-06-02T23:59" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

    await waitFor(() => {
      expect(portalRequest).toHaveBeenCalledWith(
        "put",
        "/announcements/72",
        expect.objectContaining({
          title: "Thông báo đã sửa",
          body: "Nội dung mới",
          audienceRole: "student",
          minimumLevel: 1,
          maximumLevel: 2,
          isPublic: false,
          classId: 42,
          expiresAt: "2099-06-02T16:59:00.000Z",
        }),
      );
    });
    expect(await screen.findByText("Thông báo đã sửa")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  test("does not offer editing for draft, expired, or withdrawn announcements", async () => {
    portalRequest.mockImplementation((method, path) => {
      if (path === "/classes" && method === "get") return Promise.resolve(classData);
      if (path === "/announcements/manage" && method === "get") {
        return Promise.resolve(["draft", "expired", "withdrawn"].map((status, index) => ({
          id: index + 80,
          title: `Thông báo ${status}`,
          audienceRole: "all",
          status,
          publishedAt: null,
          expiresAt: null,
        })));
      }
      return Promise.resolve([]);
    });

    render(<PortalDashboard />);
    fireEvent.click(await screen.findByRole("tab", { name: "Quản lý thông báo" }));
    await screen.findByText("Thông báo draft");

    expect(screen.queryByRole("button", { name: "Chỉnh sửa" })).not.toBeInTheDocument();
  });

  test("shows withdrawn announcement content in a read-only dialog", async () => {
    portalRequest.mockImplementation((method, path) => {
      if (path === "/classes" && method === "get") return Promise.resolve(classData);
      if (path === "/announcements/manage" && method === "get") {
        return Promise.resolve([{
          id: 84,
          title: "Thông báo đã gỡ",
          body: "Nội dung dòng một\nNội dung dòng hai",
          audienceRole: "all",
          status: "withdrawn",
          publishedAt: null,
          expiresAt: null,
        }]);
      }
      return Promise.resolve([]);
    });

    render(<PortalDashboard />);
    fireEvent.click(await screen.findByRole("tab", { name: "Quản lý thông báo" }));
    fireEvent.click(await screen.findByRole("button", { name: "Xem nội dung" }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Thông báo đã gỡ")).toBeInTheDocument();
    const announcementBody = within(dialog).getByText(/Nội dung dòng một/);
    expect(announcementBody).toHaveTextContent("Nội dung dòng một Nội dung dòng hai");
    expect(announcementBody).toHaveStyle({ whiteSpace: "pre-wrap" });
    expect(within(dialog).queryByLabelText("Nội dung")).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Chỉnh sửa" }))
      .not.toBeInTheDocument();
    expect(portalRequest).not.toHaveBeenCalledWith(
      "put",
      expect.any(String),
      expect.anything(),
    );

    fireEvent.click(within(dialog).getByRole("button", { name: "Đóng" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  test("keeps the edit dialog open and shows an error when update fails", async () => {
    const managedAnnouncement = {
      id: 73,
      title: "Thông báo hiện tại",
      body: "Nội dung hiện tại",
      audienceRole: "all",
      isPublic: false,
      status: "published",
      publishedAt: "2026-12-30T03:00:00.000Z",
      expiresAt: null,
    };
    portalRequest.mockImplementation((method, path) => {
      if (path === "/classes" && method === "get") return Promise.resolve(classData);
      if (path === "/announcements/manage" && method === "get") {
        return Promise.resolve([managedAnnouncement]);
      }
      if (path === "/announcements/73" && method === "put") {
        return Promise.reject(new Error("Không cập nhật được thông báo."));
      }
      return Promise.resolve([]);
    });

    render(<PortalDashboard />);
    fireEvent.click(await screen.findByRole("tab", { name: "Quản lý thông báo" }));
    fireEvent.click(await screen.findByRole("button", { name: "Chỉnh sửa" }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

    expect(await screen.findByText("Không cập nhật được thông báo.")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText("Tiêu đề")).toHaveValue("Thông báo hiện tại");
  });
});
