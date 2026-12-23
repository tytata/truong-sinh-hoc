import axios from "axios";

const API_URL = process.env.REACT_APP_API_URL || "/api";

export const authHeaders = () => {
  const token = localStorage.getItem("authToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const logout = async () => {
  const headers = authHeaders();
  if (!headers.Authorization) return;
  await axios.post(`${API_URL}/auth/logout`, {}, { headers });
};

export const updateUserInfo = async (userData) => {
  try {
    if (!API_URL) throw new Error("API_URL chưa được thiết lập!");
    const headers = authHeaders();
    if (!headers.Authorization) throw new Error("Không tìm thấy token!");

    const requestHeaders = {
      ...headers,
      "Content-Type": "application/json",
    };

    const response = await axios.put(`${API_URL}/auth/update-profile`, userData, { headers: requestHeaders });

    return response.data;
  } catch (error) {
    console.error("Lỗi cập nhật thông tin:", error.response?.data || error.message);
    throw error;
  }
};

export const getUserInfo = async () => {
  try {
    if (!API_URL) throw new Error("API_URL chưa được thiết lập!");
    const headers = authHeaders();
    if (!headers.Authorization) throw new Error("Không tìm thấy token!");

    const response = await axios.get(`${API_URL}/auth/info`, {
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
    });
    return response.data;
  } catch (error) {
    console.error("Lỗi khi lấy thông tin người dùng:", error);
    throw error;
  }
};

export const portalRequest = async (method, path, data) => {
  const response = await axios({
    method,
    url: `${API_URL}/portal${path}`,
    data,
    headers: authHeaders(),
  });
  return response.data;
};

export const uploadAvatar = async (file) => {
  const formData = new FormData();
  formData.append("files", file);
  const response = await axios.post(`${API_URL}/upload`, formData, {
    headers: authHeaders(),
  });
  if (!Array.isArray(response.data) || !response.data[0]?.id) {
    throw new Error("Strapi không trả về thông tin ảnh đã tải lên.");
  }
  return response.data[0];
};
