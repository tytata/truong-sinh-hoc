import { TextField, Button, Box, Typography, Alert } from "@mui/material";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Link } from "react-router-dom";

const API_URL = process.env.REACT_APP_API_URL || "/api";
const BACKEND_HOST = API_URL.replace(/\/api\/?$/, "");
const LOGO_GIF = process.env.REACT_APP_LOGO_GIF;

const LoginForm = () => {
    const [imageUrl, setImageUrl] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const navigate = useNavigate();

    useEffect(() => {
        axios
            .get(`${API_URL}/${LOGO_GIF}?populate=*`, {
                headers: {
                    "Content-Type": "application/json"
                }
            })
            .then((response) => {
                setImageUrl(`${BACKEND_HOST}${response.data.data.images.url}`);
            })
            .catch((error) => console.error("Error fetching image:", error));
    }, []);

    const handleLogin = async () => {
        setError("");
        try {
            // console.log("Sending login data:", { phoneNumber, password });
            const response = await axios.post(
                `${API_URL}/auth/login`,
                { phoneNumber, password },
                {
                    headers: {
                        "Content-Type": "application/json"
                    }
                }
            );

            if (!response.data?.jwt || !response.data?.user) {
                throw new Error("Phản hồi đăng nhập không hợp lệ.");
            }

            localStorage.setItem("authToken", response.data.jwt);
            const user = {
                id: response.data.user.id,
                name: response.data.user.fullName,
                email: response.data.user.email,
                roleName: response.data.user.roleName,
                studentLevel: response.data.user.studentLevel ?? null,
            };
            localStorage.setItem("user", JSON.stringify(user));
            const mustChangePassword =
                response.data.user.mustChangePassword === true;
            localStorage.setItem(
                "mustChangePassword",
                String(mustChangePassword),
            );
            navigate(mustChangePassword ? "/change-password" : "/");
        } catch (err) {
            console.error("Login error:", err.message);
            setError("Số điện thoại hoặc mật khẩu không đúng.");
        }
    };

    return (
        <Box
            sx={{
                display: "flex",
                flexDirection: "column",
                width: 350,
                margin: "0 auto",
                padding: 3,
                boxShadow: 3,
                borderRadius: 2,
                marginTop: 5,
                bgcolor: "background.paper",
                alignItems: "center",
            }}
        >
            {imageUrl && (
                <Link to="/"><Box
                    component="img"
                    src={imageUrl}
                    alt="Đăng nhập"
                    sx={{
                        width: 80,
                        height: 80,
                        marginBottom: 2,
                        objectFit: "cover",
                        borderRadius: "50%",
                        cursor: "pointer",
                        display: "block"
                    }}
                />
                </Link>
            )}

            <Typography variant="h5" align="center" mb={3} fontWeight="bold">
                Đăng Nhập
            </Typography>

            {error && <Alert severity="error">{error}</Alert>}

            <TextField
                label="Số điện thoại"
                type="tel"
                variant="outlined"
                margin="dense"
                fullWidth
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                autoComplete="tel"
            />
            <TextField
                label="Mật khẩu"
                type="password"
                variant="outlined"
                margin="dense"
                fullWidth
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
            />
            <Link to="/reset-password" style={{ alignSelf: "flex-start" }}>
                Quên mật khẩu?
            </Link>

            {/* Căn chỉnh 2 nút ngang nhau */}
            <Box sx={{ display: "flex", gap: "10px", width: "100%", marginTop: 2 }}>
                <Button
                    variant="contained"
                    color="primary"
                    sx={{ flex: 1, padding: 1, minWidth: "120px" }}
                    onClick={handleLogin}
                >
                    Đăng Nhập
                </Button>
                <Button
                    variant="contained"
                    color="secondary"
                    sx={{ flex: 1, padding: 1, minWidth: "120px" }}
                    component={Link}
                    to="/register"
                >
                    Đăng Ký
                </Button>
            </Box>
        </Box>
    );
};

export default LoginForm;
