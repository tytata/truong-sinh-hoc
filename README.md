# Hệ thống Trường Sinh học

Monorepo tích hợp giao diện React, CMS/danh tính Strapi, bộ chuyển workbook
Python và reverse proxy Caddy. Kiến trúc đích được mô tả trong
[`SYSTEM_INTEGRATION_SPEC.md`](./apps/converter/SYSTEM_INTEGRATION_SPEC.md).

## Trạng thái và an toàn dữ liệu

Các thay đổi hiện tại được tập hợp từ ba kho mã ở thư mục anh em. Ba kho gốc
vẫn được giữ nguyên cùng lịch sử Git riêng. Lịch sử chưa được nhập vào kho mới:
trước khi nhập cần rà soát và loại bỏ thông tin xác thực từng xuất hiện trong
lịch sử, đồng thời không đưa workbook/ảnh đầu vào vào kho hợp nhất.

Compose tích hợp dưới đây chưa được triển khai lên máy chủ thật. Không đổi DNS,
không nạp Caddyfile này vào Caddy production và không xóa volume cũ. Hãy sao
lưu dữ liệu và hoàn tất di trú/kiểm thử trước khi chuyển lưu lượng.

## Thành phần

- `apps/site`: giao diện React; Caddy chuyển các đường dẫn SPA tới Nginx.
- `apps/cms`: Strapi, nội dung, tài khoản và vai trò; kết nối vào schema
  `public`.
- `apps/converter`: Flask, xử lý workbook và metadata; chỉ admin được dùng
  thông qua xác minh token ở Strapi; metadata nằm trong schema `converter`.
- `deploy/postgres`: khởi tạo hai vai trò database riêng. Vai trò Strapi không
  được ghi vào schema converter; vai trò converter không được ghi vào schema
  Strapi.
- `Caddyfile`: định tuyến `/api/*` và `/uploads/*` tới Strapi,
  `/converter-api/*` tới converter, các đường dẫn còn lại tới giao diện.

Chỉ Caddy publish cổng HTTP/HTTPS ra host. PostgreSQL, Strapi, converter và
Nginx giao tiếp trong Docker network riêng; dữ liệu lâu dài nằm trong volume
có tên.

## Chuẩn bị cấu hình

1. Tạo `.env` từ `.env.example`.
2. Thay mọi giá trị mẫu bằng khóa riêng được tạo bằng bộ sinh số ngẫu nhiên
   an toàn. Dùng mật khẩu URL-safe cho các vai trò database và đặt mỗi dịch vụ
   một mật khẩu khác nhau.
3. Đặt `DOMAIN` thành tên miền dự kiến phục vụ. Caddy tự cấp TLS khi DNS và
   firewall đã trỏ đúng về máy chủ.
4. Không commit `.env`; các biến `REACT_APP_*` là dữ liệu công khai được đóng
   gói vào JavaScript, không được chứa bí mật.

Khởi tạo vai trò và schema PostgreSQL chỉ chạy khi volume database còn mới.
Volume hiện hữu không bị di trú hoặc xóa tự động. Trước khi dùng dữ liệu cũ,
cần sao lưu, tạo/đối chiếu quyền database và chạy quy trình di trú có thể xác
minh/khôi phục.

## Kiểm tra cấu hình và chạy

Sau khi đã cấu hình `.env`:

```bash
docker compose config --quiet
docker compose up --build -d
docker compose ps
docker compose logs -f caddy strapi converter
```

Mở `https://<DOMAIN>` sau khi các kiểm tra tình trạng đều khỏe. Lần đầu Strapi
cần thời gian build và khởi động. Không công khai cổng service nội bộ. Dừng
các container nhưng giữ dữ liệu bằng:

```bash
docker compose down
```

Không dùng `docker compose down -v` trong quy trình cập nhật hoặc triển khai
thông thường.

## Phát triển và kiểm thử

Các ứng dụng có hướng dẫn và lệnh kiểm thử riêng trong README của từng phần:

- [`apps/site/README.md`](./apps/site/README.md)
- [`apps/cms/README.md`](./apps/cms/README.md)
- [`apps/converter/README.md`](./apps/converter/README.md)

Kiểm thử Python:

```bash
cd apps/converter
python -m unittest discover -s tests -v
```

Kiểm tra shell script khởi tạo database:

```bash
sh -n deploy/postgres/01-create-service-roles.sh
```
