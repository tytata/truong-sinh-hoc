import { motion } from "framer-motion";

const chakraColors = {
    crown: "#800080", // Tím (Purple)
    thirdEye: "#4B0082", // Chàm (Indigo)
    throat: "#0000FF", // Lam (Blue)
    heart: "#008000", // Lục (Green)
    solarPlexus: "#FFFF00", // Vàng (Yellow)
    sacral: "#FFA500", // Cam (Orange)
    root: "#FF0000", // Đỏ (Red)
};

const ChakraEffect = ({ top, left, color, delay }) => (
    <motion.div
        initial={{ opacity: 0.2, scale: 1 }}
        animate={{ opacity: [0.2, 0.8, 0.2], scale: [1, 1.5, 1] }}
        transition={{
            duration: 1,
            repeat: Infinity,
            repeatDelay: 6, // Mỗi chakra sáng sau 6 giây Tổng chu kỳ là 7s (6s delay + 1s animation)
            delay: delay, // Thời gian trễ khác nhau cho từng chakra, Mỗi chakra sáng cách nhau 1 giây
        }}
        style={{
            position: "absolute",
            top: top,
            left: left,
            width: 36,
            height: 36,
            backgroundColor: chakraColors[color],
            borderRadius: "50%",
            boxShadow: `0 0 20px 10px ${chakraColors[color]}`,
        }}
    />
);
export default ChakraEffect;
