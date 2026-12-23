import {
  BrowserRouter as Router,
  Route,
  Routes,
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";
import Home from "./pages/Home";
import LoginPage from "./pages/Login";
import RegisterPage from "./pages/Register";
import UserProfile from "./pages/UserProfile";
import Dashboard from "./pages/Dashboard";
import HoaTruong from "./pages/HoaTruong";
import LopThienInfo from "./pages/LopThienInfo";
import EnrollmentConverter from "./pages/EnrollmentConverter";
import ChangeInitialPassword from "./components/ChangeInitialPassword";
import PortalDashboard from "./pages/PortalDashboard";
import PublicActivities from "./pages/PublicActivities";
import PasswordReset from "./pages/PasswordReset";

function App() {
  return (
    <Router>
      <Routes>
        <Route element={<PasswordChangeRedirect />}>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/reset-password" element={<PasswordReset />} />
          <Route path="/thong-bao" element={<PublicActivities />} />
          <Route path="/change-password" element={<ChangeInitialPassword />} />
          {/* <Route path="/zoom" element={<ZoomMeeting />} /> */}
          <Route
            path="/dashboard"
            element={<ProtectedRoute element={<Dashboard />} />}
          />
          <Route path="/hoa-truong" element={<HoaTruong />} />
          <Route
            path="/lop-thien"
            element={<ProtectedRoute element={<LopThienInfo />} />}
          />
          <Route
            path="/user-profile"
            element={<ProtectedRoute element={<UserProfile />} />}
          />
          <Route
            path="/admin/converter"
            element={<AdminRoute element={<EnrollmentConverter />} />}
          />
          <Route
            path="/portal"
            element={<ProtectedRoute element={<PortalDashboard />} />}
          />
          <Route
            path="/admin/management"
            element={<ManagerRoute element={<PortalDashboard />} />}
          />
        </Route>
      </Routes>
    </Router>
  );
}

const PasswordChangeRedirect = () => {
  const { pathname } = useLocation();
  const authToken = localStorage.getItem("authToken");
  const mustChangePassword =
    localStorage.getItem("mustChangePassword") === "true";

  if (authToken && mustChangePassword && pathname !== "/change-password") {
    return <Navigate to="/change-password" replace />;
  }
  if (authToken && !mustChangePassword && pathname === "/change-password") {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
};

// Kiểm tra nếu có token thì cho vào dashboard, nếu không chuyển về login
const ProtectedRoute = ({ element }) => {
  const authToken = localStorage.getItem("authToken");
  return authToken ? element : <Navigate to="/login" />;
};

const AdminRoute = ({ element }) => {
  const authToken = localStorage.getItem("authToken");
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    user = null;
  }

  if (!authToken) return <Navigate to="/login" replace />;
  return ["admin", "bql"].includes(user?.roleName)
    ? element
    : <Navigate to="/" replace />;
};

const ManagerRoute = ({ element }) => {
  const authToken = localStorage.getItem("authToken");
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    user = null;
  }
  if (!authToken) return <Navigate to="/login" replace />;
  return ["admin", "bql"].includes(user?.roleName)
    ? element
    : <Navigate to="/" replace />;
};

export default App;
