import { TextField, Button, Box, Typography } from "@mui/material";
import { useState, useEffect } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";

const API_URL = process.env.REACT_APP_API_URL;
const BACKEND_HOST = process.env.REACT_APP_API_URL?.replace('/api', '') || "";
const LOGO_GIF = process.env.REACT_APP_LOGO_GIF;

const RegisterForm = () => {
    const [imageUrl, setImageUrl] = useState("");
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        fullName: "",
        phoneNumber: "",
        password: "",
        address: "",
        email: "",
        dob: "",
        provinceCity: "",
        country: "",
    });

    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fetch logo image if available
    useEffect(() => {
        if (LOGO_GIF) {
            axios
                .get(`${API_URL}/${LOGO_GIF}?populate=*`, {
                    headers: {
                        "Content-Type": "application/json",
                    },
                })
                .then((response) => {
                    if (response.data?.data?.images?.url) {
                        setImageUrl(`${BACKEND_HOST}${response.data.data.images.url}`);
                    }
                })
                .catch((error) => console.error("Error fetching image:", error));
        }
    }, []);

    // Handle form field changes
    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    // Validate a single field
    const validateField = (name, value) => {
        let error = "";
        if (!value.trim()) {
            error = "Trường này không được để trống";
        } else {
            switch (name) {
                case "email":
                    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                        error = "Email không hợp lệ";
                    }
                    break;
                case "phoneNumber":
                    if (!/^\d{10,11}$/.test(value)) {
                        error = "Số điện thoại phải có 10-11 chữ số";
                    }
                    break;
                case "password":
                    if (value.length < 6) {
                        error = "Mật khẩu phải có ít nhất 6 ký tự";
                    }
                    break;
                default:
                    break;
            }
        }

        // Chỉ cập nhật state nếu có lỗi
        if (error) {
            setErrors((prevErrors) => ({ ...prevErrors, [name]: error }));
        } else {
            setErrors((prevErrors) => {
                const newErrors = { ...prevErrors };
                delete newErrors[name];
                return newErrors;
            });
        }
    };

    // Handle form submission
    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        let newErrors = {};
        Object.keys(formData).forEach((field) => {
            validateField(field, formData[field]);
            if (!formData[field]) {
                newErrors[field] = "Trường này không được để trống";
            }
        });

        setErrors(newErrors);

        // Nếu có lỗi, dừng xử lý
        if (Object.keys(newErrors).length > 0) {
            setIsSubmitting(false);
            return;
        }

        // Gửi yêu cầu đăng ký
        try {
            const response = await axios.post(`${API_URL}/auth/register`, formData, {
                headers: {
                    "Content-Type": "application/json",
                },
            });

            if (response.status !== 201 || !response.data?.user) {
                throw new Error("Phản hồi đăng ký không hợp lệ.");
            }

            alert("Đăng ký thành công! Vui lòng đăng nhập.");
            navigate("/login");

            // Reset form
            setFormData({
                fullName: "",
                phoneNumber: "",
                password: "",
                address: "",
                email: "",
                dob: "",
                provinceCity: "",
                country: "",
            });

        } catch (error) {
            console.error("Lỗi khi đăng ký:", error.response?.data?.message || error.message);
            alert(error.response?.data?.error?.message || "Đăng ký thất bại!");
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
                <Link to="/">
                    <Box
                        component="img"
                        src={imageUrl}
                        alt="Đăng ký"
                        sx={{
                            width: 90,
                            height: 90,
                            marginBottom: 2,
                            objectFit: "cover",
                            borderRadius: "50%",

                        }}
                    />
                </Link>
            )}

            <Typography variant="h5" align="center" mb={2} fontWeight="bold">
                Đăng Ký
            </Typography>

            {[
                { label: "Họ và Tên", name: "fullName" },
                { label: "Số điện thoại", name: "phoneNumber", type: "tel" },
                { label: "Mật khẩu", name: "password", type: "password", autoComplete: "new-password" },
                { label: "Địa chỉ", name: "address" },
                { label: "Tỉnh/Thành phố", name: "provinceCity" },
                { label: "Quốc gia", name: "country" },
                { label: "Email", name: "email", type: "email" },
                { label: "Ngày sinh", name: "dob", type: "date", InputLabelProps: { shrink: true } },
            ].map(({ label, name, ...rest }) => (
                <TextField
                    key={name}
                    label={label}
                    name={name}
                    variant="outlined"
                    margin="dense"
                    fullWidth
                    value={formData[name]}
                    onChange={handleChange}
                    onBlur={(e) => validateField(e.target.name, e.target.value)}
                    error={!!errors[name]}
                    helperText={errors[name]}
                    {...rest}
                />
            ))}

            <Box sx={{ display: "flex", justifyContent: "space-between", width: "100%", marginTop: 2 }}>
                <Button
                    variant="contained"
                    color="primary"
                    sx={{ flex: 1, marginRight: 1, padding: 1 }}
                    component={Link}
                    to="/login"
                >
                    Đăng Nhập
                </Button>
                <Button
                    type="submit"
                    variant="contained"
                    color="secondary"
                    sx={{ flex: 1, marginLeft: 1, padding: 1 }}
                    disabled={isSubmitting}
                >
                    {isSubmitting ? "Đang xử lý..." : "Đăng Ký"}
                </Button>
            </Box>

        </Box>
    );
};

export default RegisterForm;
