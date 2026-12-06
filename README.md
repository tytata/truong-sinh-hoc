# Hệ thống Trường Sinh học

Monorepo tích hợp giao diện React, CMS/danh tính Strapi, bộ chuyển workbook
Python và reverse proxy Caddy. Kiến trúc đích được mô tả trong
[`SYSTEM_INTEGRATION_SPEC.md`](./apps/converter/SYSTEM_INTEGRATION_SPEC.md).

## Trạng thái và an toàn dữ liệu

Mã nguồn được tập hợp từ ba kho riêng; lịch sử Git của các kho gốc không được
nhập vào monorepo. Bản triển khai production dùng cấu hình
[`docker-compose.existing-edge.yml`](./docker-compose.existing-edge.yml), với
PostgreSQL và volume mới riêng, chạy phía sau Caddy hiện hữu. Triển khai hoặc
cập nhật bằng [`deploy-existing-edge.sh`](./deploy-existing-edge.sh). Script
không thay Caddyfile, không dừng các container ArcGIS và không xóa volume.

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

## Chọn cấu hình triển khai

- **Máy chủ mới, cổng 80/443 đang trống:** dùng `docker-compose.yml`, cấu hình
  cả PostgreSQL và Caddy do monorepo quản lý.
- **Máy chủ hiện có Caddy:** dùng
  `docker-compose.existing-edge.yml`. Tệp này tạo PostgreSQL mới riêng cho
  monorepo, không publish cổng DB và không tạo Caddy mới. Chỉ các service web
  tham gia Docker network ngoài để Caddy hiện tại chuyển `/api` và
  `/uploads` tới `tsh-strapi`,
  `/converter-api/*` tới `tsh-converter`, các route còn lại tới `tsh-site`.

Không chạy cấu hình máy chủ mới trên host đang có Caddy giữ cổng 80/443. Cấu
hình existing-edge dùng database và ba volume mới của Compose; không kết nối
hoặc sửa PostgreSQL/volume ArcGIS. Volume được tạo mới nên không chứa dữ liệu
di trú. Mạng ngoài trong `.env.example` phải khớp Docker network của Caddy.

Trong site block của đúng tên miền ở Caddyfile hiện tại, các upstream của hệ
thống mới có dạng:

```caddyfile
@tsh_api path /api /api/* /uploads /uploads/*
handle @tsh_api {
    reverse_proxy tsh-strapi:1337
}

handle_path /converter-api/* {
    reverse_proxy tsh-converter:8000
}

handle {
    reverse_proxy tsh-site:80
}
```

Đây là mẫu để ghép vào site block, không phải Caddyfile thay thế. Giữ nguyên
các route khác và bảo đảm fallback `handle` không chiếm các đường dẫn đang
được phục vụ bởi ứng dụng hiện tại.

`/admin/converter` thuộc giao diện React. Strapi Admin mặc định cũng dùng
`/admin`, nên giao diện quản trị CMS chưa được mở riêng qua hostname này;
không chuyển toàn bộ `/admin/*` tới Strapi nếu chưa cấu hình đường dẫn CMS
riêng, vì sẽ làm hỏng route converter.

## Kiểm tra cấu hình và chạy trên máy chủ mới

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

## Chạy sau Caddy hiện có với PostgreSQL mới

Compose này tạo PostgreSQL mới, database `tsh` mặc định, các vai trò riêng và
schema `converter` trên volume riêng. PostgreSQL chỉ nằm trong network nội bộ;
không dừng, sửa hay kết nối vào database ArcGIS. Strapi uploads và tệp converter
cũng nằm trên các volume riêng mới.

Sao chép `.env.example` thành `.env`, thay toàn bộ secret mẫu và kiểm tra
`EXISTING_EDGE_NETWORK`. Không dùng nguyên secret mẫu. Kiểm tra cấu hình và
build trước, chưa chuyển lưu lượng:

```bash
docker compose --project-name truong-sinh-hoc \
  --env-file .env -f docker-compose.existing-edge.yml config --quiet
docker compose --project-name truong-sinh-hoc \
  --env-file .env -f docker-compose.existing-edge.yml build
```

Sau khi xác nhận Caddyfile đã sao lưu và có kế hoạch quay lui, khởi chạy stack:

```bash
docker compose --project-name truong-sinh-hoc \
  --env-file .env -f docker-compose.existing-edge.yml up -d --wait
docker compose --project-name truong-sinh-hoc \
  --env-file .env -f docker-compose.existing-edge.yml ps
```

Sau khi cả bốn service khỏe mạnh, cập nhật site block cho
`hoctruongsinhhoc.ddns.net` trong Caddyfile đang mount vào
`arcgis_auth_caddy`. Giữ nguyên site/route ArcGIS, đặc biệt endpoint `:8443`;
không thay toàn bộ Caddyfile bằng `./Caddyfile` của monorepo. Sao lưu
Caddyfile rồi chạy:

```bash
docker exec arcgis_auth_caddy \
  caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
docker exec arcgis_auth_caddy \
  caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
```

Chỉ reload cấu hình Caddy; không restart hoặc recreate container.

Kiểm tra trang chủ, API Strapi, media, đăng nhập admin và luồng tạo/tải
workbook qua domain thật. Nếu cần quay lui, khôi phục Caddyfile đã sao lưu và
reload Caddy; dừng riêng stack mới bằng `docker compose down`, tuyệt đối không
dùng `down -v`.

### Tạo tài khoản admin converter đầu tiên

Khi deploy lần đầu bằng `deploy-existing-edge.sh`, nếu database chưa có admin,
script sẽ hỏi họ tên, số điện thoại và mật khẩu tạm trong terminal tương tác.
Mật khẩu được nhập ẩn, không ghi vào `.env` hay log. Tên đăng nhập là số điện
thoại.
Tài khoản này chỉ có thể được tạo bằng endpoint bootstrap được bảo vệ bằng
secret nội bộ; đăng ký công khai vẫn chỉ tạo vai trò `user`.

Lần đăng nhập đầu tiên sẽ bắt buộc đổi mật khẩu. Backend chặn các API được bảo
vệ và converter cho đến khi đổi thành công; sau đó phiên tạm bị thu hồi và cần
đăng nhập lại bằng mật khẩu mới. Nếu đã có admin, script không hỏi hoặc thay
đổi tài khoản đó. Không sử dụng mật khẩu mặc định cố định trên website công
khai.

## Triển khai/cập nhật bằng một lệnh

Trên máy chủ có Docker, Docker Compose, Caddy đang chạy và Docker network của
Caddy, chạy tại thư mục monorepo:

```bash
./deploy-existing-edge.sh
```

Lần đầu chạy, nếu chưa có `.env`, script tạo cấu hình cho
`hoctruongsinhhoc.ddns.net` và sinh secret ngẫu nhiên; tệp `.env` được giới
hạn quyền `0600` và không bị ghi đè ở các lần chạy sau. Có thể đặt
`DEPLOY_DOMAIN` hoặc `DEPLOY_EDGE_NETWORK` trước lần chạy đầu để đổi mặc định.
Script kiểm tra cấu hình/network, build và chờ các service healthy, sau đó
kiểm tra trang chủ, trang converter và health endpoint qua HTTPS.

Trước khi chạy, Caddy phải được cấu hình định tuyến hostname tới các alias
`tsh-site`, `tsh-strapi` và `tsh-converter` theo phần trên; script chỉ xác minh
các route, không chỉnh Caddyfile. Mỗi lần chạy sẽ build lại image ứng dụng và
cập nhật stack, giữ nguyên các volume dữ liệu. Không dùng
`docker compose down -v` khi deploy.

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
