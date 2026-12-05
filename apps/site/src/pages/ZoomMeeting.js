// import { useEffect } from "react";
// import { ZoomMtg } from "@zoomus/websdk";

// const ZoomMeeting = () => {
//   useEffect(() => {
//     // Khởi tạo Zoom SDK
//     ZoomMtg.init({
//       leaveUrl: "http://www.zoom.us", // URL khi người dùng rời khỏi phòng họp
//       success: () => {
//         ZoomMtg.join({
//           meetingNumber: "MEETING_ID",
//           userName: "Người tham gia", // Tên người tham gia
//           userEmail: "EMAIL", // Email người tham gia
//           passWord: "PASSWORD", // Mật khẩu cuộc họp (nếu có)
//           apiKey: "YOUR_API_KEY",  // API Key Zoom của bạn
//           signature: "SIGNATURE",  // Chữ ký cần tạo từ backend của bạn
//           success: () => {
//             console.log("Tham gia cuộc họp thành công!");
//           },
//           error: (error) => {
//             console.error("Lỗi khi tham gia cuộc họp", error);
//           },
//         });
//       },
//       error: (error) => {
//         console.error("Lỗi khi khởi tạo Zoom SDK", error);
//       },
//     });
//   }, []);

//   return <div id="zmmtg-root"></div>;
// };

// export default ZoomMeeting;
