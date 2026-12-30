import { useEffect, useState } from "react";
import { Alert, Box, Card, CardContent, Stack, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import axios from "axios";
import Navbar from "../components/Navbar";

const API_URL = process.env.REACT_APP_API_URL || "/api";

const PublicActivities = () => {
  const [classes, setClasses] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      axios.get(`${API_URL}/portal/classes/public`),
      axios.get(`${API_URL}/portal/announcements/public`),
    ])
      .then(([classResponse, announcementResponse]) => {
        setClasses(classResponse.data);
        setAnnouncements(announcementResponse.data);
      })
      .catch(() => setError("Không tải được thông tin công khai. Vui lòng thử lại sau."));
  }, []);

  return (
    <Box>
      <Navbar />
      <Box sx={{ maxWidth: 1000, mx: "auto", px: 2, pt: 12, pb: 5 }}>
        <Typography variant="h4" sx={{ mb: 3 }}>Thông báo và lớp học</Typography>
        {error && <Alert severity="error">{error}</Alert>}
        <Typography variant="h5" sx={{ mt: 3, mb: 2 }}>Thông báo công khai</Typography>
        <Stack spacing={2}>
          {announcements.map((item) => (
            <Card key={item.id} variant="outlined">
              <CardContent>
                <Typography variant="h6">{item.title}</Typography>
                <Typography color="text.secondary">
                  {new Date(item.publishedAt).toLocaleString()}
                </Typography>
                <Typography sx={{ mt: 1, whiteSpace: "pre-wrap" }}>{item.body}</Typography>
              </CardContent>
            </Card>
          ))}
          {!announcements.length && !error && <Typography>Chưa có thông báo công khai.</Typography>}
        </Stack>

        <Card variant="outlined" sx={{ mt: 4, overflow: "hidden" }}>
          <Box
            component="header"
            sx={{ bgcolor: "primary.main", color: "primary.contrastText", px: 2, py: 1.5 }}
          >
            <Typography variant="h5">Lớp đang nhận đăng ký</Typography>
          </Box>
          <Box sx={{ p: 2 }}>
            <Stack spacing={2}>
              {classes.map((item) => (
                <Card key={item.id} variant="outlined">
                  <CardContent>
                    <Typography variant="h6">{item.title || item.meditationtype}</Typography>
                    <Typography>Cấp {item.academicLevel ?? "chưa phân cấp"}</Typography>
                    <Typography>{item.date_start}–{item.date_end} · {item.time_start}–{item.time_end}</Typography>
                    <Typography sx={{ mt: 1 }}>
                      Đăng nhập hoặc <Link to="/register">đăng ký thành viên</Link> để gửi yêu cầu tham gia.
                    </Typography>
                  </CardContent>
                </Card>
              ))}
              {!classes.length && !error && <Typography>Chưa có lớp đang nhận đăng ký.</Typography>}
            </Stack>
          </Box>
        </Card>
      </Box>
    </Box>
  );
};

export default PublicActivities;
