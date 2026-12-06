import { useState } from "react";
import { Alert, Box, Button, TextField, Typography } from "@mui/material";
import axios from "axios";
import { Navigate, useNavigate } from "react-router-dom";

const API_URL = process.env.REACT_APP_API_URL || "/api";

const ChangeInitialPassword = () => {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const authToken = localStorage.getItem("authToken");

  if (!authToken) {
    return <Navigate to="/login" replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (newPassword.length < 8) {
      setError("Mật khẩu mới phải có ít nhất 8 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Hai mật khẩu không khớp.");
      return;
    }

    setIsSubmitting(true);
    try {
      await axios.post(
        `${API_URL}/auth/change-initial-password`,
        { newPassword, confirmPassword },
        { headers: { Authorization: `Bearer ${authToken}` } },
      );
      localStorage.removeItem("authToken");
      localStorage.removeItem("user");
      localStorage.removeItem("mustChangePassword");
      window.alert("Đổi mật khẩu thành công. Hãy đăng nhập lại.");
      navigate("/login", { replace: true });
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          "Không thể đổi mật khẩu. Vui lòng thử lại.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 2,
        width: 350,
        maxWidth: "calc(100% - 32px)",
        margin: "48px auto",
        padding: 3,
        boxShadow: 3,
        borderRadius: 2,
        bgcolor: "background.paper",
      }}
    >
      <Typography variant="h5" align="center" fontWeight="bold">
        Đổi mật khẩu khởi tạo
      </Typography>
      <Typography>
        Hãy đặt mật khẩu mới để tiếp tục sử dụng tài khoản quản trị.
      </Typography>
      {error && <Alert severity="error">{error}</Alert>}
      <TextField
        label="Mật khẩu mới"
        type="password"
        autoComplete="new-password"
        value={newPassword}
        onChange={(event) => setNewPassword(event.target.value)}
        required
      />
      <TextField
        label="Nhập lại mật khẩu mới"
        type="password"
        autoComplete="new-password"
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
        required
      />
      <Typography variant="caption">
        Mật khẩu phải có ít nhất 8 ký tự.
      </Typography>
      <Button type="submit" variant="contained" disabled={isSubmitting}>
        {isSubmitting ? "Đang cập nhật..." : "Đổi mật khẩu"}
      </Button>
    </Box>
  );
};

export default ChangeInitialPassword;
