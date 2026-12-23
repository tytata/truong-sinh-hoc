# Giao diện Trường Sinh học

Ứng dụng React hiển thị các trang công khai, đăng nhập/đăng ký, khu vực người
dùng và trang quản trị chuyển workbook.

## Các trang chính

- `/`: trang chủ.
- `/login`, `/register`: đăng nhập và đăng ký qua Strapi.
- `/dashboard`, `/user-profile`: khu vực người dùng.
- `/hoa-truong`, `/lop-thien`: nội dung khóa học.
- `/admin/management`: khu vực BQL/admin; tab **Thông báo HTML** tải các trang
  trong thư mục `noti-web` qua API Strapi đã xác thực.
- `/admin/converter`: giao diện quản trị chuyển workbook, gọi API converter
  qua `/converter-api/api`.

Kiểm tra vai trò ở giao diện chỉ phục vụ điều hướng. Strapi và converter phải
tự xác thực token và quyền admin ở phía máy chủ; không coi dữ liệu
`localStorage` là bằng chứng phân quyền.

## Trạng thái tích hợp

Giao diện đã được đưa vào Compose/Caddy ở thư mục gốc monorepo. Các route API
được kiểm thử qua proxy; đường dẫn `/converter-api/api` chỉ hoạt động khi chạy
cùng stack tích hợp hoặc có proxy tương đương. Chưa di trú dữ liệu production
hoặc triển khai hệ thống lên máy chủ thật.

Hai cấu hình Compose ở thư mục gốc mount `noti-web` chỉ đọc vào container
Strapi. API chỉ trả các trang này cho tài khoản BQL/admin đã xác thực.
Thông tin dùng chung của công cụ Sơ cấp và Trung cấp được lưu riêng theo cấp
trên Strapi; lần mở sau sẽ tải bản lưu mới nhất, dùng chung giữa các thiết bị.

## Cấu hình

Tạo `.env.local` từ `.env.example`. `REACT_APP_API_URL` là địa chỉ API Strapi;
giá trị `/api` phù hợp khi proxy ngược cùng tên miền đã được cấu hình. Khi
chạy React trực tiếp trên localhost, đặt URL đầy đủ, ví dụ:

```env
REACT_APP_API_URL=http://localhost:1337/api
```

Các biến `REACT_APP_LOGO`, `REACT_APP_LOGO_GIF`,
`REACT_APP_BACKGROUND_GIF`, `REACT_APP_HOA_TRUONG`,
`REACT_APP_HOA_TRUONG_12`, `REACT_APP_LOP` và `REACT_APP_LOP_THIEN` dùng cho
nội dung/hình ảnh của giao diện. Mọi biến có tiền tố `REACT_APP_` được đóng
gói vào JavaScript gửi cho trình duyệt; tuyệt đối không đặt mật khẩu, API key
hoặc bí mật trao đổi giữa các dịch vụ trong các biến này.

## Phát triển và kiểm thử

Cần Node.js phù hợp với các phụ thuộc trong `package.json` và Yarn.

```bash
yarn install
yarn start
```

Khi Strapi và cấu hình CORS đã sẵn sàng, mở `http://localhost:3000`. Để kiểm
thử và tạo bản build:

```bash
yarn test --watchAll=false
yarn build
```

Trang converter cần proxy ngược chuyển `/converter-api/*` tới dịch vụ
Python; không đưa cổng converter nội bộ ra Internet.

## Tài liệu liên quan

- Đặc tả kiến trúc tích hợp: `../converter/SYSTEM_INTEGRATION_SPEC.md`.
- Đặc tả giao diện converter: `../converter/ENROLLMENT_WEB_SPEC.md`.
