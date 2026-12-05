import { useState, useEffect } from "react";
import { Button, CircularProgress } from "@mui/material";
import axios from "axios";
import { authHeaders } from "../api/api";

const API_URL = process.env.REACT_APP_API_URL;
const API_HOATRUONG = process.env.REACT_APP_HOA_TRUONG_12;

const HoaTruong12Button = () => {
    const [zoomLink, setZoomLink] = useState(null);
    const [loading, setLoading] = useState(true);
    const meditationtype = 'HT12';

    useEffect(() => {
        axios
            .get(`${API_URL}/${API_HOATRUONG}${meditationtype}`, {
                headers: authHeaders(),
            })
            .then((response) => {
                setZoomLink(response.data.meeting_link);
            })
            .catch((error) => {
                console.error("Lỗi khi lấy link Zoom:", error);
            })
            .finally(() => setLoading(false));
    }, []);

    return (
        <Button
            variant="contained"
            color="primary"
            disabled={!zoomLink || loading}
            href={zoomLink}
            target="_blank"
            rel="noopener noreferrer"
        >
            {loading ? <CircularProgress size={24} /> : "Tham gia Hoà Trường Sơ Trung Cấp"}
        </Button>
    );
};

export default HoaTruong12Button;
