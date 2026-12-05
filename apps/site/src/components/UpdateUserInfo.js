import React, { useState, useEffect } from "react";
import {
    TextField, Button, Box, Typography, CircularProgress,
    IconButton, InputAdornment, Stack
} from "@mui/material";
import { Visibility, VisibilityOff } from "@mui/icons-material";
import { getUserInfo, updateUserInfo } from '../api/api';

import { useNavigate } from "react-router-dom";
const UserProfile = () => {
    const [formData, setFormData] = useState({
        fullName: "", email: "", address: "",
        provinceCity: "", country: "",
        password: "", newPassword: "",
    });

    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [showPassword, setShowPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);

    // Gọi API để lấy thông tin người dùng khi page load
    useEffect(() => {
        const fetchUserData = async () => {
            try {
                const data = await getUserInfo();
                // console.log(`data: ${JSON.stringify(data)}`);
                setFormData({
                    fullName: data.fullName || "",
                    email: data.email || "",
                    address: data.address || "",
                    provinceCity: data.provinceCity || "",
                    country: data.country || "",
                    password: "", // Không hiển thị mật khẩu
                    newPassword: ""
                });
            } catch (error) {
                alert("Lỗi tải dữ liệu người dùng!");
            } finally {
                setFetching(false);
            }
        };
        fetchUserData();
    }, []);

    const validate = () => {
        let tempErrors = {};
        if (!formData.fullName.trim()) tempErrors.fullName = "Họ tên không được để trống";
        if (!formData.email.trim()) {
            tempErrors.email = "Email không được để trống";
        } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
            tempErrors.email = "Email không hợp lệ";
        }
        if (!formData.address.trim()) tempErrors.address = "Địa chỉ không được để trống";
        if (!formData.provinceCity.trim()) tempErrors.provinceCity = "Tỉnh/Thành phố không được để trống";
        if (!formData.country.trim()) tempErrors.country = "Quốc gia không được để trống";

        if (!formData.password.trim()) tempErrors.password = "Vui lòng nhập mật khẩu hiện tại";
        if (!formData.newPassword.trim()) {
            tempErrors.newPassword = "Vui lòng nhập mật khẩu mới";
        } else if (formData.newPassword.length < 6) {
            tempErrors.newPassword = "Mật khẩu mới phải có ít nhất 6 ký tự";
        }

        setErrors(tempErrors);
        return Object.keys(tempErrors).length === 0;
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        setLoading(true);
        try {
            await updateUserInfo(formData);
            alert("Cập nhật thành công!");
            setTimeout(() => {
                handleLogout();
            }, 0);
        } catch (error) {
            alert(`Lỗi cập nhật thông tin! ${error}`);
        } finally {
            setLoading(false);
        }
    };

    const [resetting, setResetting] = useState(false);
    const navigate = useNavigate();
    useEffect(() => {
        if (resetting) {
            navigate("/");
            setResetting(false);
        }
    }, [resetting, navigate]);
    const handleReset = () => {
        setFormData({
            fullName: "", email: "", address: "",
            provinceCity: "", country: "",
            password: "", newPassword: "",
        });
        // setResetting(true); // Báo hiệu để `useEffect` điều hướng
        setTimeout(() => {
            navigate("/");
        }, 0);
        setErrors({});
    };

    const handleLogout = () => {
        localStorage.removeItem("authToken"); // Xóa token
        navigate("/login"); // Quay lại trang đăng nhập
    };

    return (
        <Box sx={{
            display: "flex", justifyContent: "center",
            alignItems: "center", minHeight: "100vh",
            bgcolor: "#f9f9f9", p: 2
        }}>
            <Box sx={{
                width: "100%", maxWidth: 450,
                p: 4, boxShadow: 3, borderRadius: 2,
                bgcolor: "white", textAlign: "center"
            }}>
                <Typography variant="h5" sx={{ mb: 3, fontWeight: "bold", color: "#333" }}>
                    Cập Nhật Thông Tin
                </Typography>

                {fetching ? (
                    <CircularProgress />
                ) : (
                    <form onSubmit={handleSubmit}>
                        <Stack spacing={2}>
                            {/* Các ô nhập liệu */}
                            {[
                                { label: "Họ tên", name: "fullName" },
                                { label: "Email", name: "email", type: "email" },
                                { label: "Địa chỉ", name: "address" },
                                { label: "Tỉnh/Thành phố", name: "provinceCity" },
                                { label: "Quốc gia", name: "country" }
                            ].map(({ label, name, type = "text" }) => (
                                <TextField
                                    key={name}
                                    fullWidth label={label} name={name} type={type}
                                    value={formData[name]} onChange={handleChange}
                                    error={!!errors[name]} helperText={errors[name]}
                                    variant="outlined"
                                />
                            ))}

                            {[
                                { label: "Mật khẩu hiện tại", name: "password", show: showPassword, setShow: setShowPassword },
                                { label: "Mật khẩu mới", name: "newPassword", show: showNewPassword, setShow: setShowNewPassword }
                            ].map(({ label, name, show, setShow }) => (
                                <TextField
                                    key={name}
                                    fullWidth label={label} name={name} type={show ? "text" : "password"}
                                    value={formData[name]} onChange={handleChange}
                                    error={!!errors[name]} helperText={errors[name]}
                                    variant="outlined"
                                    InputProps={{
                                        endAdornment: (
                                            <InputAdornment position="end">
                                                <IconButton onClick={() => setShow(!show)} edge="end">
                                                    {show ? <VisibilityOff /> : <Visibility />}
                                                </IconButton>
                                            </InputAdornment>
                                        ),
                                    }}
                                />
                            ))}

                            {/* Nút Cập nhật & Hủy trên cùng một hàng */}
                            <Stack direction="row" spacing={2}>
                                <Button
                                    type="submit" variant="contained" color="primary"
                                    disabled={loading} sx={{ flex: 1, py: 1.2, fontSize: "16px" }}
                                >
                                    {loading ? <CircularProgress size={24} sx={{ color: "white" }} /> : "Cập nhật"}
                                </Button>
                                <Button
                                    variant="outlined" color="secondary" onClick={handleReset}
                                    sx={{ flex: 1, py: 1.2, fontSize: "16px" }}
                                >
                                    Hủy
                                </Button>
                            </Stack>
                        </Stack>
                    </form>
                )}
            </Box>
        </Box>
    );
};

export default UserProfile;
