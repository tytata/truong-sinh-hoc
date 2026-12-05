import Navbar from "../components/Navbar";
import { Box, Typography, Grid } from "@mui/material";
import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HoaTruongButton from "../components/HoaTruongButton";
import HoaTruong12Button from "../components/HoaTruong12Button";
import { authHeaders } from "../api/api";

const API_URL = process.env.REACT_APP_API_URL;
const BACKEND_HOST = process.env.REACT_APP_API_URL?.replace('/api', '') || "";
const BACKGROUND_GIF = process.env.REACT_APP_BACKGROUND_GIF;
const API_HOATRUONG = process.env.REACT_APP_HOA_TRUONG;

const HoaTruong = () => {
    const [bgImage, setBgImage] = useState("");
    const [showHoaTruongButton, setShowHoaTruongButton] = useState(false);
    const [showHoaTruong12Button, setShowHoaTruong12Button] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        axios.get(`${API_URL}/${BACKGROUND_GIF}?populate=*`)
            .then(res => setBgImage(`${BACKEND_HOST}${res.data.data.images.url}`))
            .catch(console.error);
    }, []);

    useEffect(() => {
        if (!localStorage.getItem("user")) return navigate("/login");

        const fetchData = async () => {
            try {
                const [htRes, ht12Res] = await Promise.all([
                    axios.get(`${API_URL}/${API_HOATRUONG}HT`, { headers: authHeaders() }),
                    axios.get(`${API_URL}/${API_HOATRUONG}HT12`, { headers: authHeaders() })
                ]);

                const now = new Date();
                const [hours, minutes, day] = [now.getHours(), now.getMinutes(), now.getDay()];

                const parseTime = (timeStr) => {
                    const [h, m] = timeStr.split(":").map(Number);
                    return h * 60 + m;
                };

                const isBetween = (start, end) => {
                    const nowTime = hours * 60 + minutes;
                    return nowTime >= start && nowTime <= end;
                };

                const htStart = parseTime(htRes.data.time_start);
                const htEnd = parseTime(htRes.data.time_end);
                setShowHoaTruongButton(isBetween(htStart, htEnd));

                const { time_start, time_end, day: dayHT12 } = ht12Res.data;
                const ht12Start = parseTime(time_start);
                const ht12End = parseTime(time_end);

                const dayMapping = {
                    "CN": 0, "Thu2": 1, "Thu3": 2, "Thu4": 3,
                    "Thu5": 4, "Thu6": 5, "Thu7": 6
                };

                const shouldShowHT12 =
                    (dayHT12 === "All" || dayMapping[dayHT12] === day) &&
                    isBetween(ht12Start, ht12End);

                setShowHoaTruong12Button(shouldShowHT12);
            } catch (err) {
                console.error("Error fetching data:", err);
            }
        };

        fetchData();
    }, [navigate]);

    return (
        <Box sx={{ height: "100vh" }}>
            <Navbar />
            <Box sx={{ height: "11%" }} />
            <Grid container sx={{ height: "100%", width: "100%" }}>
                <Grid xs={6} sx={{ width: "50%" }}>
                    <Box sx={{
                        height: "100%",
                        backgroundImage: `url(${bgImage})`,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                        backgroundRepeat: "no-repeat",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: "100vh"
                    }} />
                </Grid>
                <Grid xs={6} sx={{ width: "50%" }}>
                    <Box
                        // pl={2}
                        sx={{
                            pl: 2,
                            pr: 3.8,
                            backgroundColor: "lightgreen",
                            height: "100%",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            width: "100vh"
                        }}>
                        <Typography variant="body1" sx={{ textAlign: "center", mb: 2 }}>
                            Hoà Trường là nơi để bạn tìm thấy sự bình an và yên tĩnh trong cuộc sống, đồng thời đón nhận thêm nguồn năng lượng tích cực.
                        </Typography>
                        {showHoaTruongButton && <HoaTruongButton />}
                        {showHoaTruong12Button && (
                            <>
                                <Box sx={{ height: "20px" }} />
                                <HoaTruong12Button />
                            </>
                        )}
                    </Box>
                </Grid>
            </Grid>
        </Box>
    );
};

export default HoaTruong;
