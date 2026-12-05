import { Box, Typography, Button } from "@mui/material";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
const Dashboard = () => {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem("authToken"); // Xóa token
        navigate("/login"); // Quay lại trang đăng nhập
    };

    return (
        <Box sx={{ textAlign: "center", padding: 4 }}>
              <Navbar />
            <Typography variant="h4" fontWeight="bold" mb={2}>
                Chào mừng đến với Dashboard 🎉
            </Typography>
            <Typography variant="body1" mb={3}>
                Bạn đã đăng nhập thành công.
            </Typography>
            <Button variant="contained" color="error" onClick={handleLogout}>
                Đăng Xuất
            </Button>
        </Box>
    );
};

export default Dashboard;
