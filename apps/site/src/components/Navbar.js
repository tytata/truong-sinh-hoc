import { AppBar, Toolbar, Typography, Button } from "@mui/material";
import { Link, useNavigate } from "react-router-dom";
import { logout } from "../api/api";

const Navbar = () => {
  const navigate = useNavigate();
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    localStorage.removeItem("user");
  }

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      console.error("Không thể thu hồi phiên đăng nhập phía máy chủ.");
      window.alert(
        "Đã đăng xuất khỏi trình duyệt nhưng chưa xác nhận được với máy chủ.",
      );
    } finally {
      localStorage.removeItem("authToken");
      localStorage.removeItem("user");
      localStorage.removeItem("mustChangePassword");
      navigate("/login");
    }
  };

  return (
    <AppBar position="fixed" elevation={4}>
      <Toolbar sx={{ paddingX: 2 }}>
        {/* <Typography
          variant="h6"
          color="inherit"
          sx={{ flexGrow: 1, textDecoration: "none" }}
          component={Link}
          to="/"
        >

        </Typography> */}

        {/* Nếu người dùng đã đăng nhập */}
        {user ? (
          <>
            <Typography variant="body1" sx={{ flexGrow: 1, marginRight: 2 }}
             onClick={() => navigate(user ? "/user-profile" : "/login")}
            >
              Xin chào, {user.name}
            </Typography>
            {/* <Button
              color="inherit"
              component={Link}
              to="/user-profile"
              sx={{
                "&:hover": { backgroundColor: "rgba(255, 255, 255, 0.2)" },
                flexGrow: 1, marginRight: 2
              }}
            >
              Xin chào, {user.name}
            </Button> */}
            <Button
              color="inherit"
              component={Link}
              to="/portal"
              sx={{ "&:hover": { backgroundColor: "rgba(255, 255, 255, 0.2)" } }}
            >
              Thành viên
            </Button>
            {["student", "instructor", "bql", "admin"].includes(user.roleName) && (
              <Button
                color="inherit"
                component={Link}
                to="/hoa-truong"
                sx={{
                  "&:hover": { backgroundColor: "rgba(255, 255, 255, 0.2)" },
                }}
              >
                Hoà Trường
              </Button>
            )}
            <Button
              color="inherit"
              component={Link}
              to="/lop-thien"
              sx={{
                "&:hover": { backgroundColor: "rgba(255, 255, 255, 0.2)" },
              }}
            >
              Lớp Thiền
            </Button>

            {["admin", "bql"].includes(user.roleName) && (
              <Button
                color="inherit"
                component={Link}
                to="/admin/management"
                sx={{
                  "&:hover": { backgroundColor: "rgba(255, 255, 255, 0.2)" },
                }}
              >
                Quản trị
              </Button>
            )}
            {["admin", "bql"].includes(user.roleName) && (
              <Button color="inherit" component={Link} to="/admin/converter">
                Chuyển workbook
              </Button>
            )}

            <Button
              color="inherit"
              onClick={handleLogout}
              sx={{
                "&:hover": { backgroundColor: "rgba(255, 255, 255, 0.2)" },
              }}
            >
              Đăng Xuất
            </Button>
          </>
        ) : (
          <>
            <Typography variant="body1" sx={{ flexGrow: 1, marginRight: 2 }}>
              Xin chào, {user?.name == null ? "Khách" : user.name}
            </Typography>
            <Button color="inherit" component={Link} to="/thong-bao" sx={{ mr: 1 }}>
              Lớp & thông báo
            </Button>
            <Button
              color="inherit"
              component={Link}
              to="/login"
              sx={{
                marginRight: 2,
                "&:hover": { backgroundColor: "rgba(255, 255, 255, 0.2)" },
              }}
            >
              Đăng Nhập
            </Button>
            <Button
              color="inherit"
              component={Link}
              to="/register"
              sx={{
                "&:hover": { backgroundColor: "rgba(255, 255, 255, 0.2)" },
              }}
            >
              Đăng Ký
            </Button>
          </>
        )}
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
