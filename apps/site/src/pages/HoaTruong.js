import { useEffect, useState } from "react";
import { Alert, Box, Button, Card, CardContent, Stack, Typography } from "@mui/material";
import Navbar from "../components/Navbar";
import { portalRequest } from "../api/api";

const HoaTruong = () => {
  const [user, setUser] = useState(null);
  const [meetings, setMeetings] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      setUser(JSON.parse(localStorage.getItem("user") || "null"));
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    if (!user || !["student", "instructor", "bql", "admin"].includes(user.roleName)) {
      return;
    }
    portalRequest("get", "/hoa-truong")
      .then(setMeetings)
      .catch((requestError) => setError(
        requestError.response?.data?.error?.message || "Không tải được lịch Hòa Trường.",
      ));
  }, [user]);

  const canJoin = ["student", "instructor", "bql", "admin"].includes(user?.roleName);
  return (
    <Box>
      <Navbar />
      <Box sx={{ maxWidth: 900, mx: "auto", px: 2, pt: 12, pb: 5 }}>
        <Typography variant="h4" sx={{ mb: 2 }}>Hòa Trường</Typography>
        <Typography sx={{ mb: 3 }}>
          Lịch Hòa Trường và đường dẫn tham gia được cung cấp theo vai trò tài khoản.
        </Typography>
        {!canJoin && (
          <Alert severity="info">
            Link Zoom chỉ dành cho học viên, giảng huấn, BQL và Admin.
          </Alert>
        )}
        {error && <Alert severity="error">{error}</Alert>}
        <Stack spacing={2} sx={{ mt: 2 }}>
          {meetings.map((meeting) => (
            <Card key={meeting.id} variant="outlined">
              <CardContent>
                <Typography variant="h6">{meeting.title || meeting.meditationtype}</Typography>
                <Typography>{meeting.day} · {meeting.time_start}–{meeting.time_end}</Typography>
                <Typography>Zoom ID: {meeting.meeting_id || "—"}</Typography>
                <Typography>Passcode: {meeting.meeting_passcode || "—"}</Typography>
                {meeting.meeting_desc && <Typography sx={{ my: 1 }}>{meeting.meeting_desc}</Typography>}
                {meeting.meeting_link && (
                  <Button component="a" href={meeting.meeting_link} target="_blank" rel="noreferrer">
                    Tham gia Zoom
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
          {canJoin && !meetings.length && !error && <Typography>Hiện chưa có lịch Hòa Trường.</Typography>}
        </Stack>
      </Box>
    </Box>
  );
};

export default HoaTruong;
