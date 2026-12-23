import { useEffect, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { getUserInfo, updateUserInfo, uploadAvatar } from "../api/api";
import Navbar from "./Navbar";

const UpdateUserInfo = () => {
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    address: "",
    provinceCity: "",
    country: "",
    newDob: "",
  });
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const loadProfile = async () => {
    const data = await getUserInfo();
    setUser(data);
    setForm({
      fullName: data.fullName || "",
      email: data.email || "",
      address: data.address || "",
      provinceCity: data.provinceCity || "",
      country: data.country || "",
      newDob: data.dob || "",
    });
    const baseUrl = (process.env.REACT_APP_API_URL || "/api").replace(/\/api\/?$/, "");
    setAvatarUrl(data.avatar?.url ? `${baseUrl}${data.avatar.url}` : "");
  };

  useEffect(() => {
    loadProfile().catch((requestError) => {
      setError(requestError.response?.data?.error?.message || "Không tải được hồ sơ.");
    });
  }, []);

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Chỉ chấp nhận tệp hình ảnh.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const uploaded = await uploadAvatar(file);
      await updateUserInfo({ avatarId: uploaded.id });
      await loadProfile();
      setMessage("Đã cập nhật ảnh đại diện.");
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          "Tải ảnh thất bại. Kiểm tra quyền upload của vai trò người dùng trong Strapi.",
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (newPassword && !currentPassword) {
      setError("Cần nhập mật khẩu hiện tại để đổi mật khẩu.");
      return;
    }
    if (newPassword && newPassword.length < 8) {
      setError("Mật khẩu mới phải có ít nhất 8 ký tự.");
      return;
    }
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const result = await updateUserInfo({
        ...form,
        ...(newPassword ? { password: currentPassword, newPassword } : {}),
      });
      setUser(result.user);
      if (result.passwordChanged) {
        localStorage.removeItem("authToken");
        localStorage.removeItem("user");
        localStorage.removeItem("mustChangePassword");
        navigate("/login", { replace: true });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setMessage("Đã cập nhật hồ sơ.");
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || "Cập nhật hồ sơ thất bại.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Navbar />
      <Box sx={{ maxWidth: 620, mx: "auto", px: 2, pt: 12, pb: 5 }}>
        <Typography variant="h4" sx={{ mb: 3 }}>Hồ sơ của tôi</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
        {!user ? (
          <CircularProgress />
        ) : (
          <Stack component="form" spacing={2} onSubmit={handleSubmit}>
            <Stack direction="row" spacing={2} alignItems="center">
              <Avatar src={avatarUrl} sx={{ width: 72, height: 72 }}>
                {user.fullName?.[0] || "U"}
              </Avatar>
              <Button component="label" variant="outlined" disabled={uploading}>
                {uploading ? "Đang tải ảnh..." : "Đổi ảnh đại diện"}
                <input hidden type="file" accept="image/*" onChange={handleUpload} />
              </Button>
            </Stack>
            {[
              ["Họ tên", "fullName"],
              ["Email", "email"],
              ["Địa chỉ", "address"],
              ["Tỉnh/Thành phố", "provinceCity"],
              ["Quốc gia", "country"],
              ["Ngày sinh", "newDob", "date"],
            ].map(([label, name, type = "text"]) => (
              <TextField
                key={name}
                label={label}
                type={type}
                value={form[name]}
                onChange={(event) => setForm((current) => ({
                  ...current,
                  [name]: event.target.value,
                }))}
                InputLabelProps={type === "date" ? { shrink: true } : undefined}
              />
            ))}
            <Typography variant="h6" sx={{ pt: 1 }}>Đổi mật khẩu (không bắt buộc)</Typography>
            <TextField
              label="Mật khẩu hiện tại"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
            <TextField
              label="Mật khẩu mới"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? <CircularProgress size={22} /> : "Lưu thay đổi"}
            </Button>
          </Stack>
        )}
      </Box>
    </>
  );
};

export default UpdateUserInfo;
