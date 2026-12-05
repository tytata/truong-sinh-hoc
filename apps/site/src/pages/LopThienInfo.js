import Navbar from "../components/Navbar";
import { Grid, Box, Typography } from "@mui/material";
import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import LopHocButton from "../components/LopHocButton";
import { authHeaders } from "../api/api";

const API_URL = process.env.REACT_APP_API_URL;
const BACKEND_HOST = process.env.REACT_APP_API_URL?.replace('/api', '') || "";
const BACKGROUND_GIF = process.env.REACT_APP_BACKGROUND_GIF;
const API_LOP_THIEN = process.env.REACT_APP_LOP_THIEN; // Định nghĩa API lấy thông tin lớp thiền

const LopThienInfo = () => {
    const [bgImage, setBgImage] = useState("");
    const [showLopHocButton, setShowLopHocButton] = useState(false);
    const navigate = useNavigate();
    const meditationtype = 'TSH1'
    useEffect(() => {
        axios.get(`${API_URL}/${BACKGROUND_GIF}?populate=*`)
            .then((response) => {
                setBgImage(`${BACKEND_HOST}${response.data.data.images.url}`);
            })
            .catch((error) => console.error("Error fetching image:", error));
    }, []);

    useEffect(() => {
        const loggedIn = localStorage.getItem("user");
        if (!loggedIn) navigate("/login");
    }, [navigate]);

    useEffect(() => {
        const fetchLopThienData = async () => {
            try {
                const response = await axios.get(`${API_URL}/${API_LOP_THIEN}${meditationtype}`, {
                    headers: authHeaders(),
                });

                const { time_start, time_end, date_start, date_end } = response.data;

                const now = new Date();
                const [hours, minutes] = [now.getHours(), now.getMinutes()];
                const today = now.toISOString().split("T")[0]; // Lấy YYYY-MM-DD

                // Chuyển đổi thời gian từ chuỗi "HH:MM:SS" thành số phút
                const parseTime = (timeStr) => {
                    const [h, m] = timeStr.split(":").map(Number);
                    return h * 60 + m;
                };

                const isBetween = (start, end) => {
                    const nowTime = hours * 60 + minutes;
                    return nowTime >= start && nowTime <= end;
                };

                const isDateValid = today >= date_start && today <= date_end;
                const isTimeValid = isBetween(parseTime(time_start), parseTime(time_end));

                setShowLopHocButton(isDateValid && isTimeValid);
            } catch (error) {
                console.error("Error fetching Lop Thien data:", error);
            }
        };

        fetchLopThienData();
    }, []);

    return (
        <Box sx={{ height: "100vh" }}>
            <Navbar />
            <Box sx={{ height: "11%" }} />
            <Grid container sx={{ height: "100%", width: "100%" }}>
                {/* Cột 1 */}
                <Grid xs={6} sx={{ width: "50%" }}>
                    <Box
                        bgcolor="lightblue"
                        p={2}
                        sx={{
                            height: "100%",
                            backgroundImage: `url(${bgImage})`,
                            backgroundSize: "cover",
                            backgroundPosition: "center",
                            backgroundRepeat: "no-repeat",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            width: "100vh"
                        }}
                    />
                </Grid>

                {/* Cột 2 */}
                <Grid xs={6} sx={{ width: "50%" }}>
                    <Box
                        bgcolor="lightgreen"
                        // p={2}
                        sx={{
                            pl: 2,
                            pr: 3.8,
                            height: "100%",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            width: "100vh"
                        }}
                    >
                        <Typography variant="body1" sx={{ textAlign: "center", mb: 2 }}>
                            Lớp thiền cung cấp một không gian học hỏi và thực hành, giúp bạn cải thiện sức khỏe tinh thần và thể chất. Hãy tham gia lớp học của chúng tôi để khám phá thế giới thiền.
                        </Typography>

                        {/* Nút LopHoc chỉ hiển thị khi đủ điều kiện */}
                        {showLopHocButton && <LopHocButton />}
                    </Box>
                </Grid>
            </Grid>
        </Box>
    );
};

export default LopThienInfo;
