# CMS và dịch vụ danh tính Trường Sinh học

Dự án dùng Strapi 5 để quản lý nội dung, API và tài khoản. Trong kiến trúc đã
duyệt, Strapi là nguồn chuẩn duy nhất cho danh tính và vai trò; converter
Python kiểm tra quyền admin qua endpoint nội bộ của Strapi.

## Trạng thái tích hợp

Đã triển khai một phần: đăng ký gán vai trò người dùng phía server, đăng nhập
trả dữ liệu người dùng cho giao diện, endpoint xác minh quyền converter và
thu hồi token khi đăng xuất. Compose/Caddy tích hợp ở thư mục gốc đã được chạy
kiểm thử cô lập; luồng admin tạo và tải workbook đã qua kiểm thử toàn stack.
Việc di trú dữ liệu production và triển khai lên máy chủ thật chưa hoàn tất.

## Cấu hình

Sao chép `.env.example` thành `.env` và thay toàn bộ giá trị mẫu bằng khóa bí mật
riêng. `DATABASE_URL` phải trỏ tới PostgreSQL mà Strapi sử dụng; trong
Compose hiện có, hostname cơ sở dữ liệu là `postgres`. Phần thông tin đăng
nhập trong `DATABASE_URL` phải khớp `POSTGRES_USER`, `POSTGRES_PASSWORD` và
`POSTGRES_DB`; mã hóa các ký tự đặc biệt theo quy tắc URL.

Các biến quan trọng:

- `APP_KEYS`, `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `TRANSFER_TOKEN_SALT` và
  `JWT_SECRET`: khóa bí mật bắt buộc cho Strapi. Không dùng giá trị mẫu hoặc khóa bí mật
  đã chia sẻ.
- `DATABASE_URL`: kết nối PostgreSQL của Strapi.
- `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`: cấu hình PostgreSQL
  trong Compose hiện có.
- `CONVERTER_SERVICE_TOKEN`: bí mật trao đổi giữa các dịch vụ; phải khớp ở cấu hình
  converter và chỉ được lưu phía máy chủ.
- `API_KEY`: chỉ dành cho các tích hợp server-side cũ còn sử dụng middleware
  tương ứng. Không nhúng giá trị này vào giao diện hoặc mã JavaScript.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USERNAME`, `SMTP_PASSWORD`,
  `EMAIL_DEFAULT_FROM` và `EMAIL_DEFAULT_REPLY_TO`: cấu hình SMTP để gửi email
  khởi tạo tài khoản và mã đặt lại mật khẩu. Các giá trị mẫu chỉ phù hợp với
  máy chủ SMTP phát triển cục bộ; production phải dùng nhà cung cấp SMTP đã
  được phê duyệt và lưu thông tin xác thực trong secret store.

Không đưa `.env` vào Git, không in khóa bí mật vào nhật ký và không dùng lại
các giá trị đã từng được chia sẻ. Các khóa bí mật đã lộ cần được thay trước
khi triển khai.

## Chạy và kiểm tra

Cần Node.js trong khoảng phiên bản được khai báo ở `package.json`. Với môi
trường có PostgreSQL và các biến `.env` hợp lệ:

```bash
yarn install
yarn develop
```

Strapi chạy ở `http://localhost:1337` theo cấu hình mặc định. Để kiểm tra
build:

```bash
yarn build
```

Từ thư mục gốc monorepo, kiểm tra Compose tích hợp bằng:

```bash
docker compose --env-file .env.example config --quiet
```

Cấu hình này không thay thế quy trình di trú hoặc phê duyệt triển khai. Không
đưa cổng Strapi nội bộ ra Internet và không chạy launcher cũ để thay đổi định
tuyến Caddy đang phục vụ thực tế.

## Hợp đồng với converter

- Đăng ký công khai không cho phép người dùng tự chọn hoặc nâng vai trò.
- Converter gửi token người dùng cùng bí mật trao đổi giữa các dịch vụ tới điểm cuối
  `/api/auth/converter/verify`; Strapi xác minh token, trạng thái tài khoản,
  phiên bản token và vai trò hiện tại.
- Đăng xuất thu hồi token theo cơ chế phiên bản token. Người dùng cần đăng
  nhập lại sau khi thay đổi cơ chế token.
- Kiểm tra quyền ở giao diện không thay thế cho xác thực và phân quyền phía
  server.
- Vai trò nghiệp vụ (`user`, `student`, `instructor`, `bql`, `admin`) độc lập
  với role `authenticated` của plugin users-permissions. Tài khoản mới phải
  có role plugin để dùng API upload ảnh đại diện.
- Người dùng có thể yêu cầu mã đặt lại mật khẩu qua email tại
  `/api/auth/password-reset/request`; mã dùng một lần, lưu dưới dạng hash và
  hết hạn sau 15 phút. Xác nhận tại `/api/auth/password-reset/confirm` sẽ thu
  hồi các phiên đăng nhập hiện tại. Tài khoản cần có email hợp lệ. BQL/Admin
  cũng có thể gửi lại mã từ màn hình quản trị.
- Lớp cũ cần được gán `academicLevel` (1–4) trước khi bật quy tắc lọc theo cấp.
  Quyền upload của role `authenticated` cần được bật trong cấu hình quyền
  Users & Permissions của Strapi.

Các API nghiệp vụ chính được xác thực và kiểm tra quyền ở server:

- `/api/portal/classes`, `/api/portal/classes/:id/enroll` và
  `/api/portal/classes/:id/join-info` cho lớp học và thông tin Zoom.
- `/api/portal/announcements` và `/api/portal/announcements/:id/read` cho
  thông báo trong ứng dụng.
- `/api/portal/users`, `/api/portal/enrollments`, `/api/portal/classes/:id/attendance`
  và `/api/portal/promotions` cho tác vụ BQL/Admin và giảng huấn theo phân công.

## Tài liệu liên quan

- Đặc tả kiến trúc tích hợp: `../converter/SYSTEM_INTEGRATION_SPEC.md`.
- Đặc tả ứng dụng converter: `../converter/ENROLLMENT_WEB_SPEC.md`.
