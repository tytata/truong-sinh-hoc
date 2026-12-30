import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  useMediaQuery,
} from "@mui/material";
import Navbar from "../components/Navbar";
import { portalRequest } from "../api/api";

const NOTIFICATION_API_URL = process.env.REACT_APP_API_URL || "/api";
const notificationApiBootstrap = `<script>window.TSH_API_URL=${JSON.stringify(NOTIFICATION_API_URL).replace(/</g, "\\u003c")};</script>`;
const withNotificationApiUrl = (html) => html.replace(
  /<\/head>/i,
  (closingHead) => `${notificationApiBootstrap}${closingHead}`,
);

const roleOptions = [
  ["user", "Thành viên"],
  ["student", "Học viên"],
  ["instructor", "Giảng huấn"],
  ["bql", "BQL"],
  ["admin", "Admin"],
];

const today = () => new Date().toISOString().slice(0, 10);
const CLASS_TIME_ZONE = "Asia/Ho_Chi_Minh";

const formatClassDate = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || "");
  return match ? `${match[3]}/${match[2]}/${match[1]}` : "—";
};

const formatClassDateRange = (start, end) =>
  `${formatClassDate(start)} – ${formatClassDate(end)}`;

const formatVietnamDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: CLASS_TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
  return `${values.hour}:${values.minute} ${values.day}/${values.month}/${values.year}`;
};

const toVietnamDateTimeLocal = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLASS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
  return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}:${values.second}`;
};

const toUtcIsoFromVietnamDateTime = (value) => {
  if (!value) return null;
  const withSeconds = value.length === 16 ? `${value}:00` : value;
  const date = new Date(`${withSeconds}+07:00`);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Thời gian không hợp lệ.");
  }
  return date.toISOString();
};

const PortalDashboard = () => {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState("classes");
  const [classes, setClasses] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [managedAnnouncements, setManagedAnnouncements] = useState([]);
  const [users, setUsers] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [roster, setRoster] = useState([]);
  const [notificationPages, setNotificationPages] = useState([]);
  const [selectedNotificationPage, setSelectedNotificationPage] = useState("");
  const [notificationError, setNotificationError] = useState("");
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [attendanceDate, setAttendanceDate] = useState(today());
  const [joinInfo, setJoinInfo] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [classYear, setClassYear] = useState(String(new Date().getFullYear()));
  const [classLevelFilter, setClassLevelFilter] = useState("");
  const [classStatusFilter, setClassStatusFilter] = useState("");
  const [classSearch, setClassSearch] = useState("");
  const [createClassOpen, setCreateClassOpen] = useState(false);
  const [createAnnouncementOpen, setCreateAnnouncementOpen] = useState(false);
  const [viewingAnnouncement, setViewingAnnouncement] = useState(null);
  const [editingAnnouncement, setEditingAnnouncement] = useState(null);
  const [editingClass, setEditingClass] = useState(null);
  const [statusClass, setStatusClass] = useState(null);
  const [statusForm, setStatusForm] = useState({ status: "", reason: "" });

  const roleName = user?.roleName;
  const canManage = ["bql", "admin"].includes(roleName);
  const isInstructor = roleName === "instructor";
  const isSmallScreen = useMediaQuery("(max-width:599.95px)");
  const tabs = useMemo(() => {
    const common = [
      ["classes", "Lớp học"],
      ["announcements", "Thông báo"],
    ];
    if (canManage) {
      common.push(
        ["notification-pages", "Thông báo HTML"],
        ["users", "Người dùng"],
        ["classes-admin", "Quản lý lớp"],
        ["enrollments", "Đăng ký"],
        ["attendance", "Điểm danh"],
        ["promotions", "Xét lên cấp"],
        ["announcement-manage", "Quản lý thông báo"],
      );
    } else if (isInstructor) {
      common.push(["attendance", "Điểm danh"], ["promotions", "Đề nghị lên cấp"]);
    }
    return common;
  }, [canManage, isInstructor]);

  const classYears = useMemo(() => {
    const currentYear = String(new Date().getFullYear());
    const years = new Set([currentYear]);
    classes.forEach((item) => {
      if (item.date_start) years.add(String(item.date_start).slice(0, 4));
    });
    return [...years].filter((year) => /^\d{4}$/.test(year)).sort((a, b) => b.localeCompare(a));
  }, [classes]);

  const filteredAdminClasses = useMemo(() => classes.filter((item) => {
    if (item.date_start && String(item.date_start).slice(0, 4) !== classYear) return false;
    if (classLevelFilter && Number(classLevelFilter) !== item.academicLevel) return false;
    if (classStatusFilter && classStatusFilter !== item.status) return false;
    if (classSearch && !String(item.title || "").toLowerCase().includes(classSearch.toLowerCase())) return false;
    return true;
  }), [classes, classYear, classLevelFilter, classStatusFilter, classSearch]);

  const loadData = useCallback(async () => {
    try {
      setError("");
      const [classData, announcementData] = await Promise.all([
        portalRequest("get", "/classes"),
        portalRequest("get", "/announcements"),
      ]);
      setClasses(classData);
      setAnnouncements(announcementData);
      if (["bql", "admin"].includes(user?.roleName)) {
        const [userData, enrollmentData, promotionData, managedAnnouncementData] = await Promise.all([
          portalRequest("get", "/users"),
          portalRequest("get", "/enrollments"),
          portalRequest("get", "/promotions"),
          portalRequest("get", "/announcements/manage"),
        ]);
        setUsers(userData);
        setEnrollments(enrollmentData);
        setPromotions(promotionData);
        setManagedAnnouncements(managedAnnouncementData);
      } else if (user?.roleName === "instructor") {
        setPromotions(await portalRequest("get", "/promotions"));
      }
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          requestError.message ||
          "Không tải được dữ liệu.",
      );
    }
  }, [user]);

  useEffect(() => {
    try {
      setUser(JSON.parse(localStorage.getItem("user") || "null"));
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    if (user) loadData();
  }, [user, loadData]);

  useEffect(() => {
    if (tab !== "notification-pages" || !canManage || notificationPages.length) {
      return undefined;
    }

    let cancelled = false;
    setNotificationLoading(true);
    setNotificationError("");
    portalRequest("get", "/notification-pages")
      .then(({ pages }) => {
        if (cancelled) return;
        setNotificationPages(pages);
        setSelectedNotificationPage(pages[0]?.fileName || "");
      })
      .catch((requestError) => {
        if (!cancelled) {
          setNotificationError(
            requestError.response?.data?.error?.message ||
              requestError.message ||
              "Không tải được các trang thông báo HTML.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setNotificationLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tab, canManage, notificationPages.length]);

  const runAction = async (action, successMessage) => {
    try {
      setError("");
      await action();
      setMessage(successMessage);
      await loadData();
      return true;
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          requestError.message ||
          "Thao tác thất bại.",
      );
      return false;
    }
  };

  const openClassStatusDialog = (item) => {
    setStatusClass(item);
    setStatusForm({ status: item.status || "draft", reason: "" });
  };

  const submitClassStatus = async () => {
    if (!statusClass || !statusForm.status || !statusForm.reason.trim()) return;
    const updated = await runAction(
      () => portalRequest("post", `/classes/${statusClass.id}/status`, {
        status: statusForm.status,
        reason: statusForm.reason.trim(),
      }),
      "Đã chuyển trạng thái lớp.",
    );
    if (updated) {
      setStatusClass(null);
      setStatusForm({ status: "", reason: "" });
    }
  };

  const submitNewClass = async (data) => {
    const saved = await runAction(
      () => portalRequest("post", "/classes", data),
      data.status === "draft" ? "Đã lưu lớp nháp." : "Đã tạo và công bố lớp.",
    );
    if (!saved) return;

    const year = String(data.date_start || "").slice(0, 4);
    if (/^\d{4}$/.test(year)) setClassYear(year);
    setClassLevelFilter("");
    setClassStatusFilter("");
    setClassSearch("");
    setCreateClassOpen(false);
  };

  const loadRoster = async (classId, date = attendanceDate) => {
    const data = await portalRequest(
      "get",
      `/classes/${classId}/roster?attendanceDate=${date}`,
    );
    setRoster(data.students.map((item) => ({
      studentId: item.student.id,
      fullName: item.student.fullName,
      status: item.status,
      note: item.note,
    })));
  };

  return (
    <Box>
      <Navbar />
      <Box sx={{ maxWidth: 1200, mx: "auto", px: 2, pt: 12, pb: 5 }}>
        <Typography variant="h4" sx={{ mb: 1 }}>Khu vực thành viên</Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          {user?.name || "Người dùng"} · {roleName || "Thành viên"}
          {user?.studentLevel ? ` · Học viên cấp ${user.studentLevel}` : ""}
        </Typography>
        {error &&
          !(tab === "classes-admin" && createClassOpen) &&
          !(tab === "announcement-manage" && createAnnouncementOpen) && (
          <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        )}
        {message && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setMessage("")}>{message}</Alert>}
        <Tabs
          value={tabs.some(([key]) => key === tab) ? tab : "classes"}
          onChange={(_, value) => setTab(value)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ mb: 3 }}
        >
          {tabs.map(([key, label]) => <Tab key={key} value={key} label={label} />)}
        </Tabs>

        {tab === "classes" && (
          <Stack spacing={2}>
            {classes.map((item) => (
              <Card key={item.id} variant="outlined">
                <CardContent>
                  <Typography variant="h6">{item.title || item.meditationtype}</Typography>
                  <Typography>
                    Cấp {item.academicLevel ?? "chưa phân cấp"} · {formatClassDateRange(item.date_start, item.date_end)}
                  </Typography>
                  <Typography>
                    {item.time_start}–{item.time_end} · {{
                      draft: "Nháp",
                      published: "Đang nhận đăng ký",
                      in_progress: "Đang diễn ra",
                      completed: "Hoàn tất",
                      closed: "Đã đóng",
                    }[item.status] || "Chưa xác định trạng thái"}
                  </Typography>
                  <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                    {[3, 4].includes(item.academicLevel) ? (
                      item.community_registration_link ? (
                        <Button
                          variant="contained"
                          component="a"
                          href={item.community_registration_link}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Đăng ký tại cộng đồng Hòa Trường
                        </Button>
                      ) : (
                        <Button disabled>Chưa có link cộng đồng</Button>
                      )
                    ) : item.enrollmentStatus === "approved" &&
                      ["completed", "closed"].includes(item.status) ? (
                      <Button disabled>
                        {item.status === "completed" ? "Lớp đã hoàn tất" : "Lớp đã đóng"}
                      </Button>
                    ) : item.enrollmentStatus === "approved" ? (
                      <Button
                        variant="contained"
                        onClick={() => runAction(async () => {
                          setJoinInfo(await portalRequest("get", `/classes/${item.id}/join-info`));
                        }, "Đã tải thông tin tham gia.")}
                      >
                        Xem thông tin Zoom
                      </Button>
                    ) : item.enrollmentStatus === "pending" ? (
                      <Button disabled>Đang chờ duyệt</Button>
                    ) : item.enrollmentStatus === "rejected" ? (
                      <Button
                        variant="outlined"
                        onClick={() => runAction(
                          () => portalRequest("post", `/classes/${item.id}/enroll`, {}),
                          "Đã gửi lại đăng ký.",
                        )}
                      >
                        Đăng ký lại
                      </Button>
                    ) : (
                      <Button
                        variant="contained"
                        disabled={!item.active}
                        onClick={() => runAction(
                          () => portalRequest("post", `/classes/${item.id}/enroll`, {}),
                          "Đã gửi đăng ký, vui lòng chờ xác nhận.",
                        )}
                      >
                        Đăng ký lớp
                      </Button>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            ))}
            {!classes.length && <Typography>Hiện chưa có lớp được công bố.</Typography>}
          </Stack>
        )}

        {tab === "announcements" && (
          <Stack spacing={2}>
            {announcements.map((item) => (
              <Card key={item.id} variant="outlined">
                <CardContent>
                  <Typography variant="h6">{item.title}</Typography>
                  <Typography color="text.secondary">{new Date(item.publishedAt).toLocaleString()}</Typography>
                  <Typography sx={{ my: 1, whiteSpace: "pre-wrap" }}>{item.body}</Typography>
                  {item.class && <Typography>Lớp: {item.class.title}</Typography>}
                  {!canManage && item.class && (() => {
                    const classItem = classes.find((entry) => entry.id === item.class.id);
                    return classItem?.active &&
                      !["pending", "approved"].includes(classItem.enrollmentStatus) ? (
                        <Button
                          sx={{ mt: 1 }}
                          onClick={() => runAction(
                            () => portalRequest("post", `/classes/${classItem.id}/enroll`, {}),
                            "Đã gửi đăng ký theo thông báo, vui lòng chờ xác nhận.",
                          )}
                        >
                          Đăng ký lớp này
                        </Button>
                      ) : null;
                  })()}
                  {!item.isRead && (
                    <Button
                      sx={{ mt: 1 }}
                      onClick={() => runAction(
                        () => portalRequest("post", `/announcements/${item.id}/read`, {}),
                        "Đã đánh dấu thông báo.",
                      )}
                    >
                      Đánh dấu đã đọc
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
            {!announcements.length && <Typography>Chưa có thông báo mới.</Typography>}
          </Stack>
        )}

        {tab === "notification-pages" && canManage && (
          <Stack spacing={2}>
            {notificationError && (
              <Alert severity="error">{notificationError}</Alert>
            )}
            {notificationLoading && <Typography>Đang tải thông báo...</Typography>}
            {!notificationLoading && !notificationError && !notificationPages.length && (
              <Typography>Chưa có tệp HTML trong thư mục noti-web.</Typography>
            )}
            {!notificationLoading && notificationPages.length > 0 && (
              <>
                <TextField
                  select
                  label="Chọn thông báo"
                  value={selectedNotificationPage}
                  onChange={(event) =>
                    setSelectedNotificationPage(event.target.value)
                  }
                >
                  {notificationPages.map((page) => (
                    <MenuItem key={page.fileName} value={page.fileName}>
                      {page.title}
                    </MenuItem>
                  ))}
                </TextField>
                {notificationPages
                  .filter((page) => page.fileName === selectedNotificationPage)
                  .map((page) => (
                    <Box
                      key={page.fileName}
                      component="iframe"
                      title={page.title}
                      srcDoc={withNotificationApiUrl(page.html)}
                      sandbox="allow-scripts allow-same-origin"
                      sx={{
                        width: "100%",
                        minHeight: "75vh",
                        border: 1,
                        borderColor: "divider",
                        borderRadius: 1,
                        bgcolor: "background.paper",
                      }}
                    />
                  ))}
              </>
            )}
          </Stack>
        )}

        {tab === "users" && canManage && (
          <Stack spacing={2}>
            <CreateUserForm onCreate={(data) => runAction(
              () => portalRequest("post", "/users", data),
              "Đã tạo tài khoản và gửi email hướng dẫn đặt mật khẩu.",
            )} />
            {users.map((item) => (
              <UserCard key={item.id} user={item} onSave={(roleName, studentLevel) =>
                runAction(
                  () => portalRequest("put", `/users/${item.id}/role`, { roleName, studentLevel }),
                  "Đã cập nhật vai trò.",
                )
              } onResetPassword={() =>
                runAction(
                  () => portalRequest("put", `/users/${item.id}/reset-password`, {}),
                  "Đã gửi email đặt lại mật khẩu cho người dùng.",
                )
              } onToggleBlocked={(blocked) => runAction(
                () => portalRequest("put", `/users/${item.id}/status`, { blocked }),
                blocked ? "Đã khóa tài khoản." : "Đã mở khóa tài khoản.",
              )} onPromote={() => runAction(
                () => portalRequest("post", `/students/${item.id}/promotions`, { evidence: "Đề nghị từ màn hình quản trị." }),
                "Đã gửi đề nghị xét lên cấp.",
              )} onDemote={() => {
                if (window.confirm(
                  `Đưa ${item.fullName || item.phoneNumber} về thành viên thường (cấp 0)? Các đề nghị lên cấp đang chờ sẽ bị từ chối.`,
                )) {
                  runAction(
                    () => portalRequest("put", `/users/${item.id}/role`, {
                      roleName: "user",
                      studentLevel: null,
                    }),
                    "Đã đưa học viên về thành viên thường (cấp 0).",
                  );
                }
              }} />
            ))}
          </Stack>
        )}

        {tab === "classes-admin" && canManage && (
          <Stack spacing={3}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField select label="Năm" value={classYear}
                onChange={(event) => setClassYear(event.target.value)} sx={{ minWidth: 120 }}>
                {classYears.map((year) => <MenuItem key={year} value={year}>{year}</MenuItem>)}
              </TextField>
              <TextField select label="Cấp" value={classLevelFilter}
                onChange={(event) => setClassLevelFilter(event.target.value)} sx={{ minWidth: 140 }}>
                <MenuItem value="">Tất cả cấp</MenuItem>
                {[1, 2, 3, 4].map((level) => <MenuItem key={level} value={String(level)}>Cấp {level}</MenuItem>)}
              </TextField>
              <TextField select label="Trạng thái" value={classStatusFilter}
                onChange={(event) => setClassStatusFilter(event.target.value)} sx={{ minWidth: 180 }}>
                <MenuItem value="">Tất cả trạng thái</MenuItem>
                <MenuItem value="draft">Nháp</MenuItem>
                <MenuItem value="published">Công bố</MenuItem>
                <MenuItem value="in_progress">Đang diễn ra</MenuItem>
                <MenuItem value="completed">Hoàn tất</MenuItem>
                <MenuItem value="closed">Đã đóng</MenuItem>
              </TextField>
              <TextField label="Tìm theo tên" value={classSearch}
                onChange={(event) => setClassSearch(event.target.value)} sx={{ flex: 1 }} />
              <Button variant="contained" onClick={() => {
                setError("");
                setCreateClassOpen(true);
              }}>Tạo lớp mới</Button>
            </Stack>

            <Table sx={{ bgcolor: "background.paper" }}>
              <TableHead>
                <TableRow>
                  <TableCell>Trạng thái</TableCell>
                  <TableCell>Tên lớp</TableCell>
                  <TableCell>Cấp</TableCell>
                  <TableCell>Hạn cuối đăng ký đến</TableCell>
                  <TableCell>Diễn ra</TableCell>
                  <TableCell align="right">Thao tác</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredAdminClasses.map((item) => {
                  const statusColor =
                    item.status === "published" ? "#e8f5e9"
                    : item.status === "in_progress" ? "#fff8e1"
                    : ["completed", "closed"].includes(item.status) ? "#eeeeee"
                    : "#ffffff";
                  return (
                    <TableRow key={item.id} sx={{ bgcolor: statusColor }}>
                      <TableCell>
                        {{ draft: "Nháp", published: "Công bố", in_progress: "Đang diễn ra", completed: "Hoàn tất", closed: "Đã đóng" }[item.status] || item.status}
                      </TableCell>
                      <TableCell>{item.title || item.meditationtype}</TableCell>
                      <TableCell>Cấp {item.academicLevel || "-"}</TableCell>
                      <TableCell>
                        {[3, 4].includes(item.academicLevel)
                          ? "Cộng đồng Hòa Trường"
                          : item.registration_end
                            ? formatVietnamDateTime(item.registration_end)
                            : "Chưa đặt hạn"}
                      </TableCell>
                      <TableCell>{formatClassDateRange(item.date_start, item.date_end)}</TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={1} justifyContent="flex-end">
                          <Button size="small" onClick={() => setEditingClass(item)}>Sửa</Button>
                          <Button size="small" onClick={() => openClassStatusDialog(item)}>
                            Trạng thái
                          </Button>
                          <Button size="small" color="error" onClick={() => {
                            if (window.confirm("Đóng hoặc xóa lớp này? Lớp có lịch sử đăng ký sẽ được đóng và giữ dữ liệu.")) {
                              runAction(() => portalRequest("delete", `/classes/${item.id}`), "Đã đóng hoặc xóa lớp.");
                            }
                          }}>Đóng/Xóa</Button>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            {!filteredAdminClasses.length && <Typography>Không có lớp phù hợp bộ lọc.</Typography>}

            <Dialog open={createClassOpen} onClose={() => setCreateClassOpen(false)} fullWidth maxWidth="md">
              <DialogTitle>Tạo lớp mới</DialogTitle>
              <DialogContent>
                {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                <CreateClassForm onCreate={submitNewClass} />
              </DialogContent>
              <DialogActions>
                <Button onClick={() => setCreateClassOpen(false)}>Đóng</Button>
              </DialogActions>
            </Dialog>

            <Dialog open={Boolean(editingClass)} onClose={() => setEditingClass(null)} fullWidth maxWidth="md">
              <DialogTitle>Sửa lớp</DialogTitle>
              <DialogContent>
                {editingClass && (
                  <EditClassForm
                    item={editingClass}
                    instructors={users.filter((candidate) => candidate.roleName === "instructor")}
                    onSave={(data) => runAction(
                      () => portalRequest("put", `/classes/${editingClass.id}`, data),
                      "Đã cập nhật lớp.",
                    ).finally(() => setEditingClass(null))}
                  />
                )}
              </DialogContent>
              <DialogActions>
                <Button onClick={() => setEditingClass(null)}>Đóng</Button>
              </DialogActions>
            </Dialog>

            <Dialog open={Boolean(statusClass)} onClose={() => setStatusClass(null)} fullWidth maxWidth="sm">
              <DialogTitle>Chuyển trạng thái lớp</DialogTitle>
              <DialogContent>
                <Stack spacing={2} sx={{ pt: 1 }}>
                  <Typography>
                    {statusClass?.title || statusClass?.meditationtype} · Trạng thái hiện tại:{" "}
                    {{ draft: "Nháp", published: "Công bố", in_progress: "Đang diễn ra", completed: "Hoàn tất", closed: "Đã đóng" }[statusClass?.status] || statusClass?.status || "Nháp"}
                  </Typography>
                  <TextField
                    select
                    required
                    label="Trạng thái mới"
                    value={statusForm.status}
                    onChange={(event) => setStatusForm((current) => ({
                      ...current,
                      status: event.target.value,
                    }))}
                  >
                    <MenuItem value="draft">Nháp</MenuItem>
                    <MenuItem value="published">Công bố</MenuItem>
                    <MenuItem value="in_progress">Đang diễn ra</MenuItem>
                    <MenuItem value="completed">Hoàn tất</MenuItem>
                    <MenuItem value="closed">Đã đóng</MenuItem>
                  </TextField>
                  <TextField
                    required
                    multiline
                    minRows={2}
                    label="Lý do chuyển trạng thái"
                    value={statusForm.reason}
                    onChange={(event) => setStatusForm((current) => ({
                      ...current,
                      reason: event.target.value,
                    }))}
                  />
                </Stack>
              </DialogContent>
              <DialogActions>
                <Button onClick={() => setStatusClass(null)}>Hủy</Button>
                <Button
                  variant="contained"
                  disabled={!statusForm.status || !statusForm.reason.trim()}
                  onClick={submitClassStatus}
                >
                  Xác nhận chuyển trạng thái
                </Button>
              </DialogActions>
            </Dialog>
          </Stack>
        )}

        {tab === "enrollments" && canManage && (
          <Stack spacing={2}>
            {enrollments.filter((item) => item.status === "pending").map((item) => (
              <Card key={item.id} variant="outlined">
                <CardContent>
                  <Typography variant="h6">{item.student?.fullName} · {item.class?.title}</Typography>
                  <Typography>{item.student?.phoneNumber}</Typography>
                  <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                    {["approved", "rejected"].map((status) => (
                      <Button key={status} variant={status === "approved" ? "contained" : "outlined"}
                        onClick={() => runAction(
                          () => portalRequest("put", `/enrollments/${item.id}/review`, { status }),
                          status === "approved" ? "Đã duyệt đăng ký." : "Đã từ chối đăng ký.",
                        )}>
                        {status === "approved" ? "Duyệt" : "Từ chối"}
                      </Button>
                    ))}
                  </Stack>
                </CardContent>
              </Card>
            ))}
            {!enrollments.some((item) => item.status === "pending") && <Typography>Không có đăng ký chờ duyệt.</Typography>}
          </Stack>
        )}

        {tab === "attendance" && (canManage || isInstructor) && (
          <Stack spacing={2}>
            <TextField select label="Lớp" value={selectedClassId}
              onChange={(event) => {
                setSelectedClassId(event.target.value);
                setRoster([]);
              }}>
              {classes.map((item) => <MenuItem key={item.id} value={item.id}>{item.title}</MenuItem>)}
            </TextField>
            <TextField type="date" label="Ngày điểm danh" value={attendanceDate}
              onChange={(event) => setAttendanceDate(event.target.value)}
              InputLabelProps={{ shrink: true }} />
            <Button disabled={!selectedClassId} variant="outlined"
              onClick={() => loadRoster(selectedClassId).catch((requestError) =>
                setError(requestError.response?.data?.error?.message || requestError.message))}>
              Tải danh sách học viên
            </Button>
            {roster.map((student) => (
              <Stack key={student.studentId} direction={{ xs: "column", sm: "row" }} spacing={2} alignItems="center">
                <Typography sx={{ flex: 1 }}>{student.fullName}</Typography>
                <TextField select label="Trạng thái" value={student.status}
                  onChange={(event) => setRoster((current) => current.map((row) =>
                    row.studentId === student.studentId ? { ...row, status: event.target.value } : row))}>
                  <MenuItem value="present">Có mặt</MenuItem>
                  <MenuItem value="absent">Vắng</MenuItem>
                  <MenuItem value="excused">Có phép</MenuItem>
                </TextField>
              </Stack>
            ))}
            {roster.length > 0 && (
              <Button variant="contained" onClick={() => runAction(
                () => portalRequest("post", `/classes/${selectedClassId}/attendance`, {
                  attendanceDate,
                  entries: roster.map(({ studentId, status }) => ({ studentId, status })),
                }),
                "Đã lưu điểm danh.",
              )}>Lưu điểm danh</Button>
            )}
          </Stack>
        )}

        {tab === "promotions" && (canManage || isInstructor) && (
          <Stack spacing={2}>
            {isInstructor && (
              <PromotionRequestForm
                classes={classes}
                onRequest={(studentId, data) => runAction(
                  () => portalRequest("post", `/students/${studentId}/promotions`, data),
                  "Đã gửi đề nghị xét lên cấp.",
                )}
              />
            )}
            {promotions.filter((item) => item.status === "pending").map((item) => (
              <Card key={item.id} variant="outlined">
                <CardContent>
                  <Typography variant="h6">{item.student?.fullName}</Typography>
                  <Typography>Cấp {item.fromLevel} → cấp {item.requestedLevel} · {item.attendanceCount} buổi có mặt · {item.status}</Typography>
                  <Typography>{item.evidence}</Typography>
                  {item.requestedBy?.fullName && (
                    <Typography color="text.secondary">
                      Đề nghị bởi: {item.requestedBy.fullName}
                    </Typography>
                  )}
                  {canManage && item.status === "pending" && (
                    <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                      {["approved", "rejected"].map((status) => (
                        <Button key={status} onClick={() => runAction(
                          () => portalRequest("put", `/promotions/${item.id}/review`, { status }),
                          status === "approved" ? "Đã duyệt lên cấp." : "Đã từ chối đề nghị.",
                        )}>
                          {status === "approved" ? "Duyệt lên cấp" : "Từ chối"}
                        </Button>
                      ))}
                    </Stack>
                  )}
                </CardContent>
              </Card>
            ))}
            {!promotions.some((item) => item.status === "pending") && (
              <Typography>Không có đề nghị lên cấp đang chờ.</Typography>
            )}
          </Stack>
        )}

        {tab === "announcement-manage" && canManage && (() => {
          const statusLabels = {
            draft: "Nháp",
            published: "Đang phát hành",
            expired: "Đã hết hạn",
            withdrawn: "Đã gỡ",
          };
          const statusColors = {
            draft: "#ffffff",
            published: "#e8f5e9",
            expired: "#eeeeee",
            withdrawn: "#eeeeee",
          };
          const audienceLabel = (item) => {
            const roleLabel = item.audienceRole === "all"
              ? "Tất cả thành viên"
              : roleOptions.find(([value]) => value === item.audienceRole)?.[1]
                || item.audienceRole;
            const levelRange = item.minimumLevel || item.maximumLevel
              ? ` · Cấp ${item.minimumLevel || 1}–${item.maximumLevel || 4}`
              : "";
            return `${roleLabel}${levelRange}`;
          };
          const withdrawButton = (item) => item.status === "published" ? (
            <Button
              color="error"
              size="small"
              onClick={() => runAction(
                () => portalRequest("post", `/announcements/${item.id}/withdraw`, {}),
                "Đã gỡ thông báo.",
              )}
            >
              Gỡ công bố
            </Button>
          ) : null;
          const editButton = (item) => item.status === "published" ? (
            <Button
              size="small"
              onClick={() => {
                setError("");
                setEditingAnnouncement(item);
                setCreateAnnouncementOpen(true);
              }}
            >
              Chỉnh sửa
            </Button>
          ) : null;
          const viewButton = (item) => item.status === "withdrawn" ? (
            <Button
              size="small"
              onClick={() => setViewingAnnouncement(item)}
            >
              Xem nội dung
            </Button>
          ) : null;
          return (
            <Stack spacing={2}>
              <Stack direction="row" justifyContent="flex-end">
                <Button variant="contained" onClick={() => {
                  setError("");
                  setEditingAnnouncement(null);
                  setCreateAnnouncementOpen(true);
                }}>
                  Soạn thông báo
                </Button>
              </Stack>
              {isSmallScreen ? (
                <Stack spacing={2}>
                  {managedAnnouncements.map((item) => (
                    <Card
                      key={item.id}
                      variant="outlined"
                      sx={{ bgcolor: statusColors[item.status] || "#ffffff" }}
                    >
                      <CardContent>
                        <Typography variant="h6">{item.title}</Typography>
                        <Typography>Trạng thái: {statusLabels[item.status] || item.status}</Typography>
                        <Typography>Nhóm nhận: {audienceLabel(item)}</Typography>
                        <Typography>
                          Phát hành: {item.publishedAt ? formatVietnamDateTime(item.publishedAt) : "Chưa phát hành"}
                        </Typography>
                        <Typography>
                          Hạn: {item.expiresAt ? formatVietnamDateTime(item.expiresAt) : "Không có hạn"}
                        </Typography>
                        {editButton(item)}
                        {withdrawButton(item)}
                        {viewButton(item)}
                      </CardContent>
                    </Card>
                  ))}
                </Stack>
              ) : (
                <Table sx={{ bgcolor: "background.paper" }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Trạng thái</TableCell>
                      <TableCell>Tiêu đề</TableCell>
                      <TableCell>Nhóm nhận</TableCell>
                      <TableCell>Phát hành</TableCell>
                      <TableCell>Hạn hết hạn</TableCell>
                      <TableCell align="right">Thao tác</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {managedAnnouncements.map((item) => (
                      <TableRow
                        key={item.id}
                        sx={{ bgcolor: statusColors[item.status] || "#ffffff" }}
                      >
                        <TableCell>{statusLabels[item.status] || item.status}</TableCell>
                        <TableCell>{item.title}</TableCell>
                        <TableCell>{audienceLabel(item)}</TableCell>
                        <TableCell>
                          {item.publishedAt ? formatVietnamDateTime(item.publishedAt) : "Chưa phát hành"}
                        </TableCell>
                        <TableCell>
                          {item.expiresAt ? formatVietnamDateTime(item.expiresAt) : "Không có hạn"}
                        </TableCell>
                        <TableCell align="right">
                          <Stack direction="row" spacing={1} justifyContent="flex-end">
                            {editButton(item)}
                            {withdrawButton(item)}
                            {viewButton(item)}
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              {!managedAnnouncements.length && <Typography>Chưa có thông báo.</Typography>}
              <Dialog
                open={createAnnouncementOpen}
                onClose={() => {
                  setCreateAnnouncementOpen(false);
                  setEditingAnnouncement(null);
                }}
                fullWidth
                maxWidth="md"
              >
                <DialogTitle>{editingAnnouncement ? "Chỉnh sửa thông báo" : "Soạn thông báo"}</DialogTitle>
                <DialogContent>
                  {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                  {createAnnouncementOpen && (
                    <AnnouncementForm
                      key={editingAnnouncement ? `edit-${editingAnnouncement.id}` : "new"}
                      announcement={editingAnnouncement}
                      classes={classes}
                      onSubmit={async (data) => {
                        const isEditing = Boolean(editingAnnouncement);
                        const created = await runAction(
                          () => isEditing
                            ? portalRequest("put", `/announcements/${editingAnnouncement.id}`, data)
                            : portalRequest("post", "/announcements", data),
                          isEditing ? "Đã cập nhật thông báo." : "Đã phát hành thông báo.",
                        );
                        if (created) {
                          setCreateAnnouncementOpen(false);
                          setEditingAnnouncement(null);
                        }
                      }}
                    />
                  )}
                </DialogContent>
                <DialogActions>
                  <Button onClick={() => {
                    setCreateAnnouncementOpen(false);
                    setEditingAnnouncement(null);
                  }}>Đóng</Button>
                </DialogActions>
              </Dialog>
              <Dialog
                open={Boolean(viewingAnnouncement)}
                onClose={() => setViewingAnnouncement(null)}
                fullWidth
                maxWidth="md"
              >
                <DialogTitle>Xem nội dung thông báo</DialogTitle>
                <DialogContent>
                  {viewingAnnouncement && (
                    <Stack spacing={2}>
                      <Typography variant="h6">{viewingAnnouncement.title}</Typography>
                      <Typography sx={{ whiteSpace: "pre-wrap" }}>
                        {viewingAnnouncement.body}
                      </Typography>
                    </Stack>
                  )}
                </DialogContent>
                <DialogActions>
                  <Button onClick={() => setViewingAnnouncement(null)}>Đóng</Button>
                </DialogActions>
              </Dialog>
            </Stack>
          );
        })()}
      </Box>
      <Dialog open={Boolean(joinInfo)} onClose={() => setJoinInfo(null)} fullWidth maxWidth="sm">
        <DialogTitle>Thông tin tham gia lớp</DialogTitle>
        <DialogContent>
          {joinInfo && (
            <Stack spacing={1}>
              <Typography variant="h6">{joinInfo.title}</Typography>
              <Typography>{joinInfo.time_start}–{joinInfo.time_end} · {formatClassDateRange(joinInfo.date_start, joinInfo.date_end)}</Typography>
              <Typography>Zoom ID: {joinInfo.meeting_id || "—"}</Typography>
              <Typography>Passcode: {joinInfo.meeting_passcode || "—"}</Typography>
              <Typography>{joinInfo.meeting_desc}</Typography>
              {joinInfo.meeting_link && <Button component="a" href={joinInfo.meeting_link} target="_blank" rel="noreferrer">Mở Zoom</Button>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions><Button onClick={() => setJoinInfo(null)}>Đóng</Button></DialogActions>
      </Dialog>
    </Box>
  );
};

const UserCard = ({ user, onSave, onResetPassword, onToggleBlocked, onPromote, onDemote }) => {
  const [roleName, setRoleName] = useState(user.roleName);
  const [studentLevel, setStudentLevel] = useState(user.studentLevel ?? 1);
  useEffect(() => {
    setRoleName(user.roleName);
    setStudentLevel(user.studentLevel ?? 1);
  }, [user.roleName, user.studentLevel]);
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h6">{user.fullName || user.phoneNumber}</Typography>
        <Typography>{user.phoneNumber} · {user.email || "Chưa có email"} · {user.blocked ? "Đã khóa" : "Đang hoạt động"}</Typography>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 2 }}>
          <TextField select label="Vai trò" value={roleName} onChange={(event) => setRoleName(event.target.value)}>
            {roleOptions.map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
          </TextField>
          {roleName === "student" && (
            <TextField select label="Cấp học viên" value={studentLevel}
              onChange={(event) => setStudentLevel(Number(event.target.value))}>
              {[1, 2, 3, 4].map((level) => <MenuItem key={level} value={level}>Cấp {level}</MenuItem>)}
            </TextField>
          )}
          <Button onClick={() => onSave(roleName, roleName === "student" ? studentLevel : null)}>Lưu vai trò</Button>
          <Button color="warning" onClick={onResetPassword}>Tạo mật khẩu tạm</Button>
          {user.roleName !== "admin" && user.roleName !== "bql" && (
            <Button color={user.blocked ? "success" : "error"}
              onClick={() => onToggleBlocked(!user.blocked)}>
              {user.blocked ? "Mở khóa" : "Khóa tài khoản"}
            </Button>
          )}
          {["user", "student"].includes(user.roleName) && (
            <Button onClick={onPromote}>Đề nghị lên cấp</Button>
          )}
          {user.roleName === "student" && (
            <Button color="warning" onClick={onDemote}>Đưa về cấp 0</Button>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
};

const CreateUserForm = ({ onCreate }) => {
  const [form, setForm] = useState({ fullName: "", phoneNumber: "", email: "" });
  const change = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h6" sx={{ mb: 2 }}>Tạo tài khoản thành viên</Typography>
        <Stack spacing={2}>
          <TextField label="Họ tên" value={form.fullName} onChange={change("fullName")} />
          <TextField label="Số điện thoại" value={form.phoneNumber} onChange={change("phoneNumber")} />
          <TextField required type="email" label="Email" value={form.email} onChange={change("email")} />
          <Button variant="contained" onClick={() => onCreate(form)}>Tạo tài khoản</Button>
        </Stack>
      </CardContent>
    </Card>
  );
};

const EditClassForm = ({ item, instructors, onSave }) => {
  const [form, setForm] = useState({
    title: item.title || "",
    academicLevel: item.academicLevel || 1,
    meditationtype: item.meditationtype || "TSH1",
    meeting_link: item.meeting_link || "",
    community_registration_link: item.community_registration_link || "",
    meeting_id: item.meeting_id || "",
    meeting_passcode: item.meeting_passcode || "",
    meeting_desc: item.meeting_desc || "",
    time_start: item.time_start || "19:00:00",
    time_end: item.time_end || "21:00:00",
    date_start: item.date_start || today(),
    date_end: item.date_end || today(),
    registration_end: toVietnamDateTimeLocal(item.registration_end),
    active: Boolean(item.active),
    status: item.status || "draft",
    instructorIds: item.instructorIds || [],
  });
  const change = (field) => (event) => setForm((current) => ({
    ...current,
    [field]: field === "academicLevel" ? Number(event.target.value) : event.target.value,
  }));
  return (
    <>
      <Typography variant="h6" sx={{ mb: 2 }}>Cập nhật: {item.title}</Typography>
      <Stack spacing={2}>
        <TextField label="Tên lớp" value={form.title} onChange={change("title")} />
        <TextField select label="Cấp lớp" value={form.academicLevel} onChange={change("academicLevel")}>
          {[1, 2, 3, 4].map((level) => <MenuItem key={level} value={level}>Cấp {level}</MenuItem>)}
        </TextField>
        <TextField label="Link Zoom" value={form.meeting_link} onChange={change("meeting_link")} />
        {[3, 4].includes(form.academicLevel) ? (
          <TextField
            required
            label="Link cộng đồng Hòa Trường"
            value={form.community_registration_link}
            onChange={change("community_registration_link")}
          />
        ) : (
          <TextField type="datetime-local" step="1" label="Kết thúc đăng ký" value={form.registration_end}
            onChange={change("registration_end")} InputLabelProps={{ shrink: true }} />
        )}
        <TextField label="Zoom ID" value={form.meeting_id} onChange={change("meeting_id")} />
        <TextField label="Passcode" value={form.meeting_passcode} onChange={change("meeting_passcode")} />
        <TextField label="Mô tả" value={form.meeting_desc} onChange={change("meeting_desc")} />
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <TextField type="date" label="Ngày bắt đầu" value={form.date_start} onChange={change("date_start")} InputLabelProps={{ shrink: true }} />
          <TextField type="date" label="Ngày kết thúc" value={form.date_end} onChange={change("date_end")} InputLabelProps={{ shrink: true }} />
          <TextField type="time" label="Bắt đầu" value={form.time_start} onChange={change("time_start")} InputLabelProps={{ shrink: true }} />
          <TextField type="time" label="Kết thúc" value={form.time_end} onChange={change("time_end")} InputLabelProps={{ shrink: true }} />
        </Stack>
        <FormControlLabel control={<Checkbox checked={form.active}
          onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))} />}
          label="Đang nhận đăng ký" />
        <Typography variant="subtitle2">Giảng huấn được phân công</Typography>
        {instructors.map((instructor) => (
          <FormControlLabel key={instructor.id}
            control={<Checkbox checked={form.instructorIds.includes(instructor.id)}
              onChange={(event) => setForm((current) => ({
                ...current,
                instructorIds: event.target.checked
                  ? [...current.instructorIds, instructor.id]
                  : current.instructorIds.filter((id) => id !== instructor.id),
              }))} />}
            label={instructor.fullName || instructor.phoneNumber} />
        ))}
        <Button onClick={() => onSave({
          ...form,
          registration_end: toUtcIsoFromVietnamDateTime(form.registration_end),
        })}>Lưu lớp</Button>
      </Stack>
    </>
  );
};

const CreateClassForm = ({ onCreate }) => {
  const [form, setForm] = useState({
    title: "",
    academicLevel: 1,
    meditationtype: "TSH1",
    meeting_link: "",
    community_registration_link: "",
    meeting_id: "",
    meeting_passcode: "",
    meeting_desc: "",
    time_start: "19:00:00",
    time_end: "21:00:00",
    date_start: today(),
    date_end: today(),
    registration_end: "",
    active: true,
    status: "published",
  });
  const change = (field) => (event) => setForm((current) => ({
    ...current,
    [field]: field === "academicLevel" ? Number(event.target.value) : event.target.value,
  }));
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h6" sx={{ mb: 2 }}>Tạo lớp mới</Typography>
        <Stack spacing={2}>
          <TextField label="Tên lớp" value={form.title} onChange={change("title")} />
          <TextField select label="Cấp lớp" value={form.academicLevel} onChange={change("academicLevel")}>
            {[1, 2, 3, 4].map((level) => <MenuItem key={level} value={level}>Cấp {level}</MenuItem>)}
          </TextField>
          <TextField label="Link Zoom" value={form.meeting_link} onChange={change("meeting_link")} />
          {[3, 4].includes(form.academicLevel) ? (
            <TextField
              required
              label="Link cộng đồng Hòa Trường"
              value={form.community_registration_link}
              onChange={change("community_registration_link")}
            />
          ) : (
            <TextField type="datetime-local" step="1" label="Kết thúc đăng ký" value={form.registration_end}
              onChange={change("registration_end")} InputLabelProps={{ shrink: true }} />
          )}
          <TextField label="Zoom ID" value={form.meeting_id} onChange={change("meeting_id")} />
          <TextField label="Zoom passcode" value={form.meeting_passcode} onChange={change("meeting_passcode")} />
          <TextField label="Mô tả" value={form.meeting_desc} onChange={change("meeting_desc")} />
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField type="date" label="Ngày bắt đầu" value={form.date_start} onChange={change("date_start")} InputLabelProps={{ shrink: true }} />
            <TextField type="date" label="Ngày kết thúc" value={form.date_end} onChange={change("date_end")} InputLabelProps={{ shrink: true }} />
            <TextField type="time" label="Bắt đầu" value={form.time_start} onChange={change("time_start")} InputLabelProps={{ shrink: true }} />
            <TextField type="time" label="Kết thúc" value={form.time_end} onChange={change("time_end")} InputLabelProps={{ shrink: true }} />
          </Stack>
          <Stack direction="row" spacing={2}>
            <Button variant="outlined" onClick={() => onCreate({
              ...form,
              registration_end: toUtcIsoFromVietnamDateTime(form.registration_end),
              status: "draft",
              active: false,
            })}>Lưu nháp</Button>
            <Button variant="contained" onClick={() => onCreate({
              ...form,
              registration_end: toUtcIsoFromVietnamDateTime(form.registration_end),
              status: "published",
              active: true,
            })}>Tạo và công bố lớp</Button>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
};

const AnnouncementForm = ({ classes, announcement, onSubmit }) => {
  const [form, setForm] = useState(() => ({
    title: announcement?.title || "",
    body: announcement?.body || "",
    audienceRole: announcement?.audienceRole || "all",
    minimumLevel: announcement?.minimumLevel ?? "",
    maximumLevel: announcement?.maximumLevel ?? "",
    isPublic: Boolean(announcement?.isPublic),
    classId: announcement?.class?.id ?? "",
    expiresAt: toVietnamDateTimeLocal(announcement?.expiresAt),
  }));
  const change = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  return (
    <Stack spacing={2} sx={{ pt: 1 }}>
      <TextField label="Tiêu đề" value={form.title} onChange={change("title")} />
      <TextField label="Nội dung" multiline minRows={5} value={form.body} onChange={change("body")} />
      <TextField
        type="datetime-local"
        label="Hạn hết hạn (không bắt buộc)"
        value={form.expiresAt}
        onChange={change("expiresAt")}
        InputLabelProps={{ shrink: true }}
      />
      <TextField select label="Gắn với lớp (không bắt buộc)" value={form.classId} onChange={change("classId")}>
        <MenuItem value="">Không gắn lớp</MenuItem>
        {classes.map((item) => (
          <MenuItem key={item.id} value={item.id}>{item.title}</MenuItem>
        ))}
      </TextField>
      <TextField select label="Nhóm nhận" value={form.audienceRole} onChange={change("audienceRole")}>
        {roleOptions.map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
        <MenuItem value="all">Tất cả thành viên</MenuItem>
      </TextField>
      <Stack spacing={1}>
        <Stack spacing={0.5}>
          <Typography variant="subtitle2">Giới hạn cấp học (không bắt buộc)</Typography>
          <Typography variant="body2" color="text.secondary">
            Khoảng cấp được chọn dùng để lọc người nhận. Chọn "Không giới hạn" nếu không cần giới hạn cấp học.
          </Typography>
        </Stack>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <TextField
            select
            fullWidth
            sx={{ flex: { sm: 1 }, minWidth: 0 }}
            label="Cấp học từ"
            value={form.minimumLevel}
            onChange={change("minimumLevel")}
          >
            <MenuItem value="">Không giới hạn</MenuItem>
            {[1, 2, 3, 4].map((level) => <MenuItem key={level} value={level}>{level}</MenuItem>)}
          </TextField>
          <TextField
            select
            fullWidth
            sx={{ flex: { sm: 1 }, minWidth: 0 }}
            label="Cấp học đến"
            value={form.maximumLevel}
            onChange={change("maximumLevel")}
          >
            <MenuItem value="">Không giới hạn</MenuItem>
            {[1, 2, 3, 4].map((level) => <MenuItem key={level} value={level}>{level}</MenuItem>)}
          </TextField>
        </Stack>
      </Stack>
      <FormControlLabel control={<Checkbox checked={form.isPublic}
        onChange={(event) => setForm((current) => ({ ...current, isPublic: event.target.checked }))} />}
        label="Cho phép khách vãng lai xem thông báo này" />
      <Button variant="contained" onClick={() => onSubmit({
        ...form,
        classId: form.classId || null,
        minimumLevel: form.minimumLevel || null,
        maximumLevel: form.maximumLevel || null,
        expiresAt: toUtcIsoFromVietnamDateTime(form.expiresAt),
      })}>{announcement ? "Lưu thay đổi" : "Phát hành"}</Button>
    </Stack>
  );
};

const PromotionRequestForm = ({ classes, onRequest }) => {
  const [classId, setClassId] = useState("");
  const [students, setStudents] = useState([]);
  const [studentId, setStudentId] = useState("");
  const [evidence, setEvidence] = useState("");
  const [error, setError] = useState("");

  const loadStudents = async (value) => {
    setClassId(value);
    setStudentId("");
    setStudents([]);
    setError("");
    if (!value) return;
    try {
      const roster = await portalRequest("get", `/classes/${value}/roster`);
      setStudents(roster.students.map((entry) => entry.student));
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          "Không tải được học viên của lớp.",
      );
    }
  };

  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h6" sx={{ mb: 2 }}>Đề nghị xét lên cấp</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack spacing={2}>
          <TextField select label="Lớp được phân công" value={classId}
            onChange={(event) => loadStudents(event.target.value)}>
            {classes.map((item) => (
              <MenuItem key={item.id} value={item.id}>{item.title}</MenuItem>
            ))}
          </TextField>
          <TextField select label="Học viên" value={studentId}
            onChange={(event) => setStudentId(event.target.value)} disabled={!students.length}>
            {students.map((student) => (
              <MenuItem key={student.id} value={student.id}>
                {student.fullName || student.phoneNumber}
              </MenuItem>
            ))}
          </TextField>
          <TextField label="Minh chứng / ghi chú" multiline minRows={2}
            value={evidence} onChange={(event) => setEvidence(event.target.value)} />
          <Button variant="contained" disabled={!classId || !studentId}
            onClick={() => onRequest(studentId, { classId: Number(classId), evidence })}>
            Gửi đề nghị
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
};

export default PortalDashboard;
