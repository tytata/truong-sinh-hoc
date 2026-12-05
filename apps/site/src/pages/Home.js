// Trang chủ
// import { Box } from "@mui/material";
import Navbar from "../components/Navbar";
// import ChakraEffect from "../components/ChakraEffect";
import { Grid, Box, Typography } from "@mui/material";
import { useState, useEffect } from "react";
import axios from "axios";

const API_URL = process.env.REACT_APP_API_URL;
const BACKEND_HOST = process.env.REACT_APP_API_URL?.replace('/api', '') || "";
// const LOGO = process.env.REACT_APP_LOGO;
// const LOGO_GIF = process.env.REACT_APP_LOGO_GIF;
const BACKGROUND_GIF = process.env.REACT_APP_BACKGROUND_GIF;
const Home = () => {
    const [bgImage, setBgImage] = useState("");
    // const navigate = useNavigate();
    useEffect(() => {
        axios.get(`${API_URL}/${BACKGROUND_GIF}?populate=*`)
            .then((response) => {
                setBgImage(`${BACKEND_HOST}${response.data.data.images.url}`)
                // console.log(`image data.images.url :: ${JSON.stringify(response.data.data.images.url)}`);
            })
            .catch((error) => console.error("Error fetching image:", error));
    }, []);
    // useEffect(() => {
    //     const loggedIn = localStorage.getItem("user");
    //     // if (!loggedIn) {
    //     //     navigate("/login");
    //     // }
    // }, []);
    return (
        <Box sx={{ height: "100vh" }}>
            <Navbar />
            <Box sx={{ height: "11%" }}></Box>
            <Grid container sx={{ height: "100%", width: "100%" }}>
                {/* Cột 1 */}
                <Grid xs={6} sx={{ width: "50%" }}>
                    <Box
                        bgcolor="lightblue"
                        p={2}
                        sx={{
                            height: "100%",
                            backgroundImage: `url(${bgImage})`,
                            // backgroundImage: "url('http://localhost:1337/uploads/Logo_6f58b10baf.jpg')",
                            backgroundSize: "cover", // Chỉnh sửa từ contain thành cover
                            backgroundPosition: "center",
                            backgroundRepeat: "no-repeat",
                            position: "relative",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            width: "100vh"
                        }}
                    >
                        {/* <ChakraEffect top="30%" left="47%" color="crown" delay={0} />
                        <ChakraEffect top="33%" left="47%" color="thirdEye" delay={1} />
                        <ChakraEffect top="40%" left="47%" color="throat" delay={2} />
                        <ChakraEffect top="46.3%" left="47%" color="heart" delay={3} />
                        <ChakraEffect top="53%" left="47%" color="solarPlexus" delay={4} />
                        <ChakraEffect top="57.1%" left="47%" color="sacral" delay={5} />
                        <ChakraEffect top="60.6%" left="47%" color="root" delay={6} /> */}
                    </Box>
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
                            backgroundColor: "lightgreen",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: "100vh",
                            position: "relative",  // Thêm position relative cho cột này nếu cần
                        }}
                    >
                        <Typography variant="body1">
                            Thiền Dưỡng Sinh Trường Sinh học là phương pháp kết hợp giữa thiền và các bài tập dưỡng sinh giúp cải thiện sức khỏe toàn diện, duy trì sự sống lâu dài và chống lại các bệnh tật. Đây là một phương pháp đã được chứng minh qua nhiều năm nghiên cứu và ứng dụng trong việc tăng cường sức khỏe thể chất và tinh thần.
                        </Typography>
                    </Box>
                </Grid>

            </Grid>


        </Box>
    );
}

export default Home;
