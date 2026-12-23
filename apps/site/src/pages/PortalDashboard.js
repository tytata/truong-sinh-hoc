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

const PortalDashboard = () => {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState("classes");
  const [classes, setClasses] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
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

  const roleName = user?.roleName;
  const canManage = ["bql", "admin"].includes(roleName);
  const isInstructor = roleName === "instructor";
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
        ["announcement-admin", "Soạn thông báo"],
      );
    } else if (isInstructor) {
      common.push(["attendance", "Điểm danh"], ["promotions", "Đề nghị lên cấp"]);
    }
    return common;
  }, [canManage, isInstructor]);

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
        const [userData, enrollmentData, promotionData] = await Promise.all([
          portalRequest("get", "/users"),
          portalRequest("get", "/enrollments"),
          portalRequest("get", "/promotions"),
        ]);
        setUsers(userData);
        setEnrollments(enrollmentData);
        setPromotions(promotionData);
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
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          requestError.message ||
          "Thao tác thất bại.",
      );
    }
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
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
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
                    Cấp {item.academicLevel ?? "chưa phân cấp"} · {item.date_start}–{item.date_end}
                  </Typography>
                  <Typography>
                    {item.time_start}–{item.time_end} · {item.active ? "Đang nhận đăng ký" : "Tạm đóng"}
                  </Typography>
                  <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                    {item.enrollmentStatus === "approved" ? (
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
              )} />
            ))}
          </Stack>
        )}

        {tab === "classes-admin" && canManage && (
          <Stack spacing={3}>
            <CreateClassForm onCreate={(data) => runAction(
              () => portalRequest("post", "/classes", data),
              "Đã tạo và công bố lớp.",
            )} />
            {classes.map((item) => (
              <Card key={item.id} variant="outlined">
                <CardContent>
                  <EditClassForm
                    item={item}
                    instructors={users.filter((candidate) => candidate.roleName === "instructor")}
                    onSave={(data) => runAction(
                      () => portalRequest("put", `/classes/${item.id}`, data),
                      "Đã cập nhật lớp.",
                    )}
                  />
                  <Button color="error" onClick={() => {
                    if (window.confirm("Đóng lớp này? Lịch sử đăng ký và điểm danh sẽ được giữ lại.")) {
                      runAction(() => portalRequest("delete", `/classes/${item.id}`), "Đã đóng lớp.");
                    }
                  }}>
                    Đóng lớp
                  </Button>
                </CardContent>
              </Card>
            ))}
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
            {promotions.map((item) => (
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
            {!promotions.length && <Typography>Chưa có đề nghị lên cấp.</Typography>}
          </Stack>
        )}

        {tab === "announcement-admin" && canManage && (
          <CreateAnnouncementForm classes={classes} onCreate={(data) => runAction(
            () => portalRequest("post", "/announcements", data),
            "Đã phát hành thông báo.",
          )} />
        )}
      </Box>
      <Dialog open={Boolean(joinInfo)} onClose={() => setJoinInfo(null)} fullWidth maxWidth="sm">
        <DialogTitle>Thông tin tham gia lớp</DialogTitle>
        <DialogContent>
          {joinInfo && (
            <Stack spacing={1}>
              <Typography variant="h6">{joinInfo.title}</Typography>
              <Typography>{joinInfo.time_start}–{joinInfo.time_end} · {joinInfo.date_start}–{joinInfo.date_end}</Typography>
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

const UserCard = ({ user, onSave, onResetPassword, onToggleBlocked, onPromote }) => {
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
    meeting_id: item.meeting_id || "",
    meeting_passcode: item.meeting_passcode || "",
    meeting_desc: item.meeting_desc || "",
    time_start: item.time_start || "19:00:00",
    time_end: item.time_end || "21:00:00",
    date_start: item.date_start || today(),
    date_end: item.date_end || today(),
    active: Boolean(item.active),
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
        <Button onClick={() => onSave(form)}>Lưu lớp</Button>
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
    meeting_id: "",
    meeting_passcode: "",
    meeting_desc: "",
    time_start: "19:00:00",
    time_end: "21:00:00",
    date_start: today(),
    date_end: today(),
    active: true,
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
          <TextField label="Zoom ID" value={form.meeting_id} onChange={change("meeting_id")} />
          <TextField label="Zoom passcode" value={form.meeting_passcode} onChange={change("meeting_passcode")} />
          <TextField label="Mô tả" value={form.meeting_desc} onChange={change("meeting_desc")} />
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField type="date" label="Ngày bắt đầu" value={form.date_start} onChange={change("date_start")} InputLabelProps={{ shrink: true }} />
            <TextField type="date" label="Ngày kết thúc" value={form.date_end} onChange={change("date_end")} InputLabelProps={{ shrink: true }} />
            <TextField type="time" label="Bắt đầu" value={form.time_start} onChange={change("time_start")} InputLabelProps={{ shrink: true }} />
            <TextField type="time" label="Kết thúc" value={form.time_end} onChange={change("time_end")} InputLabelProps={{ shrink: true }} />
          </Stack>
          <Button variant="contained" onClick={() => onCreate(form)}>Tạo và công bố lớp</Button>
        </Stack>
      </CardContent>
    </Card>
  );
};

const CreateAnnouncementForm = ({ classes, onCreate }) => {
  const [form, setForm] = useState({ title: "", body: "", audienceRole: "all", minimumLevel: "", maximumLevel: "", isPublic: false, classId: "" });
  const change = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h6" sx={{ mb: 2 }}>Soạn thông báo</Typography>
        <Stack spacing={2}>
          <TextField label="Tiêu đề" value={form.title} onChange={change("title")} />
          <TextField label="Nội dung" multiline minRows={5} value={form.body} onChange={change("body")} />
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
          <Stack direction="row" spacing={2}>
            <TextField select label="Từ cấp" value={form.minimumLevel} onChange={change("minimumLevel")}>
              <MenuItem value="">Không giới hạn</MenuItem>
              {[1, 2, 3, 4].map((level) => <MenuItem key={level} value={level}>{level}</MenuItem>)}
            </TextField>
            <TextField select label="Đến cấp" value={form.maximumLevel} onChange={change("maximumLevel")}>
              <MenuItem value="">Không giới hạn</MenuItem>
              {[1, 2, 3, 4].map((level) => <MenuItem key={level} value={level}>{level}</MenuItem>)}
            </TextField>
          </Stack>
          <FormControlLabel control={<Checkbox checked={form.isPublic}
            onChange={(event) => setForm((current) => ({ ...current, isPublic: event.target.checked }))} />}
            label="Cho phép khách vãng lai xem thông báo này" />
          <Button variant="contained" onClick={() => onCreate({
            ...form,
            classId: form.classId || null,
            minimumLevel: form.minimumLevel || null,
            maximumLevel: form.maximumLevel || null,
          })}>Phát hành</Button>
        </Stack>
      </CardContent>
    </Card>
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
