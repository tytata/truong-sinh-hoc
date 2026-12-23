import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Link as MuiLink,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import axios from "axios";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";

const API_URL = process.env.REACT_APP_API_URL || "/api";

const PasswordReset = () => {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [requested, setRequested] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const requestCode = async (event) => {
    event.preventDefault();
    setError("");
    try {
      const response = await axios.post(`${API_URL}/auth/password-reset/request`, {
        email,
      });
      setMessage(response.data.message);
      setRequested(true);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          "Không thể gửi mã xác minh. Vui lòng thử lại sau.",
      );
    }
  };

  const confirmReset = async (event) => {
    event.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("Hai mật khẩu không khớp.");
      return;
    }
    try {
      const response = await axios.post(`${API_URL}/auth/password-reset/confirm`, {
        email,
        code,
        newPassword,
        confirmPassword,
      });
      localStorage.removeItem("authToken");
      localStorage.removeItem("user");
      localStorage.removeItem("mustChangePassword");
      setMessage(response.data.message);
      setCompleted(true);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          "Không thể đặt lại mật khẩu. Kiểm tra mã xác minh rồi thử lại.",
      );
    }
  };

  return (
    <Box>
      <Navbar />
      <Box sx={{ maxWidth: 520, mx: "auto", px: 2, pt: 12, pb: 5 }}>
        <Typography variant="h4" sx={{ mb: 3 }}>Đặt lại mật khẩu</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
        {!requested ? (
          <Stack component="form" spacing={2} onSubmit={requestCode}>
            <Typography>
              Nhập email đã đăng ký. Mã xác minh chỉ dùng một lần và hết hạn sau 15 phút.
            </Typography>
            <TextField
              required
              label="Email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <Button type="submit" variant="contained">Gửi mã xác minh</Button>
          </Stack>
        ) : completed ? (
          <MuiLink component={Link} to="/login" underline="hover">
            Quay lại đăng nhập
          </MuiLink>
        ) : (
          <Stack component="form" spacing={2} onSubmit={confirmReset}>
            <TextField
              required
              label="Mã xác minh trong email"
              autoComplete="one-time-code"
              inputProps={{ inputMode: "numeric", maxLength: 6 }}
              value={code}
              onChange={(event) => setCode(event.target.value.trim())}
            />
            <TextField
              required
              label="Mật khẩu mới"
              type="password"
              autoComplete="new-password"
              inputProps={{ minLength: 8 }}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
            <TextField
              required
              label="Nhập lại mật khẩu mới"
              type="password"
              autoComplete="new-password"
              inputProps={{ minLength: 8 }}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
            <Button type="submit" variant="contained">Xác nhận đặt lại</Button>
            <Button type="button" onClick={() => {
              setRequested(false);
              setMessage("");
              setCode("");
            }}>
              Gửi lại mã
            </Button>
          </Stack>
        )}
      </Box>
    </Box>
  );
};

export default PasswordReset;
