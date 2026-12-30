# Đặc tả tích hợp hệ thống Trường Sinh học

## Mục tiêu

Tích hợp giao diện thiền, CMS/API và chức năng chuyển workbook thành một sản
phẩm có cùng tên miền, luồng đăng nhập và quy trình triển khai. Giữ nguyên
nghiệp vụ hiện có của từng phần; không viết lại bộ xử lý Excel chỉ để đồng
nhất ngôn ngữ hoặc framework.

Đặc tả này bổ sung cho [đặc tả ứng dụng chuyển workbook](./ENROLLMENT_WEB_SPEC.md)
và [đặc tả tạo workbook](./ENROLLMENT_EXCEL_SPEC.md).

## Thành phần và ranh giới

- **Giao diện:** giữ ứng dụng React trong `meditation-spa`, phục vụ trang
  công khai và các trang người dùng. Bổ sung trang quản trị chuyển workbook
  vào ứng dụng này.
- **CMS và danh tính:** giữ Strapi trong `tsh-strapi` để quản lý nội dung,
  lịch học, liên kết Zoom, người dùng và vai trò. Strapi là nguồn chuẩn duy
  nhất cho danh tính và quyền truy cập của ứng dụng.
- **Bộ chuyển workbook:** giữ bộ xử lý Python/Flask trong `web-tsh` để xác
  thực đầu vào, quản lý template, tạo workbook và trạng thái tác vụ. Dịch vụ
  này không duy trì tài khoản hoặc mật khẩu người dùng riêng trong môi trường
  production.
- **Điểm vào:** chỉ Caddy nhận lưu lượng HTTP/HTTPS công khai. Các service
  ứng dụng và cơ sở dữ liệu giao tiếp qua Docker network riêng.
- Đưa ba phần vào một kho mã chung theo cấu trúc dễ nhận biết, ví dụ:
  `apps/site`, `apps/cms`, `apps/converter`. Giữ lịch sử Git hoặc ghi rõ cách
  nhập từng kho; không xóa bản gốc hoặc dữ liệu triển khai trước khi xác minh
  bản hợp nhất.

## Định tuyến cùng tên miền

Với `https://hoctruongsinhhoc.ddns.net`:

- `/` và các route giao diện như `/login`, `/register`,
  `/admin/converter` phục vụ ứng dụng React dạng SPA, có cơ chế fallback về
  trang gốc cho route phía trình duyệt.
- `/api/*` được chuyển tiếp tới Strapi. Tệp media của Strapi được phục vụ
  theo cấu hình hiện có mà không làm lộ cổng nội bộ.
- `/converter-api/*` được chuyển tiếp tới dịch vụ Python. API này không được
  publish cổng trực tiếp trên host.
- Định tuyến Caddy phải xử lý các đường dẫn cụ thể trước fallback giao diện.
  Các route API không được trả nhầm HTML của React.
- Website, Strapi, converter và PostgreSQL dùng HTTPS ở ranh giới công khai;
  kết nối nội bộ chỉ mở trong Docker network cần thiết.
- Không để launcher cũ của từng dự án cùng sửa site mặc định của Caddy. Chỉ
  một cấu hình Compose/launcher tích hợp sở hữu định tuyến production.

## Xác thực và phân quyền

- Dùng tài khoản hiện có trong Strapi làm danh tính duy nhất. Vai trò admin
  phải được gán bởi quản trị viên phía máy chủ; endpoint đăng ký công khai
  không được cho phép người dùng tự chọn hoặc tự nâng vai trò.
- Quy trình bootstrap admin đầu tiên phải dùng secret nội bộ, chỉ chạy khi
  chưa có admin và buộc đổi mật khẩu tạm ngay lần đăng nhập đầu tiên.
- Các route giao diện React chỉ phục vụ điều hướng và trải nghiệm. Mọi API
  liệt kê, tải lên, chọn, xóa template; tạo tác vụ; xem trạng thái; xóa hoặc
  tải kết quả đều phải xác thực và kiểm tra quyền ở phía máy chủ.
- Chỉ admin đã xác thực được sử dụng chức năng chuyển workbook. Người dùng
  thông thường không được truy cập API converter bằng cách tự sửa URL hoặc
  request.
- Dịch vụ Python xác minh quyền thông qua cơ chế tin cậy giữa các service
  với Strapi. Ưu tiên endpoint xác minh nội bộ: Strapi xác thực token người
  dùng, tra cứu vai trò hiện tại và chỉ trả kết quả cho converter khi thông
  tin xác thực service-to-service hợp lệ. Không dùng API key nhúng trong
  JavaScript, role do client gửi, dữ liệu `localStorage` hoặc tên người dùng
  trong request làm bằng chứng quyền.
- Bí mật service-to-service chỉ được lưu trong cấu hình bảo mật phía máy
  chủ, không gửi về trình duyệt, không ghi log và có quy trình luân chuyển.
- Token/session hết hạn hoặc bị thu hồi phải làm mất quyền truy cập các tác
  vụ tiếp theo. Không để trạng thái đăng nhập cũ trong trình duyệt vượt qua
  kiểm tra máy chủ.
- Giữ nguyên các yêu cầu CSRF, cookie an toàn, giới hạn thử đăng nhập và
  chống lộ dữ liệu cá nhân trong
  [đặc tả ứng dụng chuyển workbook](./ENROLLMENT_WEB_SPEC.md).

## Cơ sở dữ liệu và tệp

- PostgreSQL là hệ quản trị dữ liệu duy nhất của hệ thống tích hợp. Nội dung,
  tài khoản và vai trò do Strapi sở hữu; metadata tác vụ, template và trạng
  thái xử lý do converter sở hữu bằng schema/migration riêng.
- Không để hai service dùng chung quyền ghi vào bảng của service kia. Không
  tạo bản sao tài khoản trong SQLite của converter và không lưu workbook,
  ảnh hoặc tệp nhị phân trong PostgreSQL.
- Dữ liệu tác vụ và template phải được giữ trong vùng lưu trữ tệp riêng tư,
  tách khỏi image. Áp dụng giới hạn, thời hạn lưu và dọn dẹp theo đặc tả
  converter. Template thư viện được giữ cho đến khi admin xóa.
- Cơ sở dữ liệu và tệp lâu dài phải tồn tại qua việc thay container hoặc
  build lại image. Sao lưu database và thư viện template trước khi di chuyển
  hoặc đổi cấu hình lưu trữ.
- Di chuyển dữ liệu người dùng, nội dung, uploads, template và SQLite hiện
  có theo kế hoạch có thể kiểm tra và khôi phục; không xóa dữ liệu nguồn cho
  đến khi xác minh đầy đủ bản đích.

## Quản lý lớp học

- Portal quản trị phải cung cấp danh sách lớp theo năm thay cho danh sách card
  quản trị hiện tại.
- Năm được mặc định là năm hiện tại và danh sách được lọc theo `date_start`.
- Trang quản lý hỗ trợ thêm, sửa, công bố, đóng và xóa từng lớp theo hàng.
- Lớp phải có trạng thái nháp, công bố, đang diễn ra, hoàn tất hoặc đóng.
- Hết hạn đăng ký tự chuyển lớp sang đang diễn ra; hết hạn lớp tự chuyển sang
  hoàn tất.
- BQL/Admin có phương án chuyển trạng thái thủ công kèm lý do để khôi phục
  trạng thái khi tác vụ tự động theo thời hạn bị lỗi.
- Cấp 1 tham chiếu mẫu Sơ cấp và Cấp 2 tham chiếu mẫu Trung cấp khi tạo mô tả.
- Cấp 3 và Cấp 4 không dùng mẫu chưa tồn tại; đăng ký được chuyển sang link
  cộng đồng Hòa Trường do admin nhập trong form lớp.
- Quy tắc đầy đủ, giao diện, API, xác thực dữ liệu và tiêu chí nghiệm thu nằm
  trong [CLASS_MANAGEMENT_SPEC.md](../../CLASS_MANAGEMENT_SPEC.md).

## Quản lý cấp học viên

- BQL/Admin có thể đưa trực tiếp học viên cấp 1–4 về thành viên thường cấp 0;
  các yêu cầu lên cấp đang chờ của học viên đó tự bị từ chối với lý do hệ thống.
- Tab xét cấp chỉ hiển thị đề nghị đang chờ; sau khi xử lý, đề nghị biến mất
  khỏi tab nhưng bản ghi vẫn được giữ lại.
- Mọi thay đổi cấp thực tế được ghi audit gồm cấp trước/sau, người thực hiện,
  thời điểm và nguồn thay đổi; audit không hiển thị trong tab xét cấp.
- Thao tác cấp 0 tuân thủ quyền quản lý vai trò hiện hành và vô hiệu hóa phiên
  đăng nhập cũ; không xóa dữ liệu lớp hoặc điểm danh.
- Quy tắc đầy đủ về đề nghị, duyệt, hạ cấp, quyền và lỗi nằm trong
  [PROMOTION_MANAGEMENT_SPEC.md](../../PROMOTION_MANAGEMENT_SPEC.md).

## Trang hoạt động công khai

- Mục **Lớp đang nhận đăng ký** được trình bày trong khung có header màu theo
  theme hiện tại; nội dung từng lớp và liên kết đăng ký được giữ nguyên.

## Quản lý thông báo

- BQL/Admin có một tab **Quản lý thông báo** chứa danh sách thông báo đã phát
  hành, nháp, hết hạn hoặc đã gỡ; nút soạn mở form trong dialog.
- Thông báo có thể đặt hạn hết hạn tùy chọn; khi tới hạn, thông báo tự ẩn khỏi
  danh sách thành viên và khách công khai nhưng vẫn được giữ trong quản lý.
- BQL/Admin có thể gỡ công bố thủ công; nội dung và lịch sử đọc được giữ lại.
- BQL/Admin có thể chỉnh sửa ngay thông báo đang phát hành; thông báo nháp, hết
  hạn hoặc đã gỡ chỉ xem được.
- BQL/Admin có thể xem nội dung thông báo đã gỡ trong dialog chỉ đọc.
- Form soạn/sửa thông báo có nhãn và hướng dẫn rõ ràng cho hai giới hạn cấp học;
  hai ô chia đều chiều rộng trên màn hình rộng và xếp dọc, chiếm toàn chiều
  rộng trên màn hình hẹp. Chi tiết giao diện và cách lọc được quy định trong
  đặc tả quản lý thông báo.
- Hàng bảng và card thông báo có màu nền theo trạng thái, dùng cùng bảng màu
  với quản lý lớp; trạng thái hết hạn và đã gỡ dùng màu xám nhưng vẫn có nhãn
  riêng.
- Thông báo không đặt hạn tiếp tục hiển thị cho đến khi được gỡ.
- Quy tắc đầy đủ về giao diện, API, vòng đời, quyền và tiêu chí nghiệm thu nằm
  trong [ANNOUNCEMENT_MANAGEMENT_SPEC.md](../../ANNOUNCEMENT_MANAGEMENT_SPEC.md).

## Biên dịch, cấu hình và vận hành

- Một cấu hình Compose ở cấp hệ thống khởi chạy Caddy, giao diện React,
  Strapi, PostgreSQL và converter. Các service có health check và thứ tự
  khởi động phù hợp; lỗi một service không được hiển thị như triển khai hoàn
  tất.
- Caddy là service duy nhất publish cổng web công khai. PostgreSQL, Strapi
  và converter không publish cổng quản trị/API trực tiếp ra host.
- Dùng một bộ cấu hình môi trường production được bảo vệ. Secret, mật khẩu,
  API key và token không được commit, đóng gói vào frontend hoặc ghi log.
  Các giá trị đã từng được commit phải được luân chuyển trước khi triển khai
  tích hợp.
- Một launcher/checklist triển khai quản lý toàn bộ stack và Caddy. Không
  chạy đồng thời các launcher cũ có thể đổi upstream của site mặc định.
- Có quy trình backup, cập nhật, health check, rollback và khôi phục dữ liệu.
  Không xóa volume trong triển khai/cập nhật thông thường.
- Giữ hỗ trợ phát triển cục bộ có cấu hình riêng; tuyệt đối không dùng secret
  production hoặc mở các service nội bộ ra mạng công khai trong chế độ này.

## Di trú và chuyển đổi

1. Lập danh mục dữ liệu, secret, domain, DNS, Caddy routes, cổng và volume
   hiện tại; sao lưu PostgreSQL, SQLite, uploads, template và cấu hình.
2. Tạo cấu hình Compose tích hợp, các network/volume riêng và health check
   mà chưa chuyển DNS hoặc xóa stack cũ.
3. Chuẩn hóa đăng nhập/đăng ký và vai trò Strapi; xác minh quyền admin ở
   backend trước khi bật converter.
4. Di chuyển dữ liệu converter sang PostgreSQL và vùng tệp mới; kiểm tra số
   bản ghi, template, quyền truy cập và khả năng tạo workbook.
5. Triển khai route Caddy, kiểm thử đầy đủ trên môi trường không công khai,
   sau đó chuyển lưu lượng theo kế hoạch có rollback.
6. Chỉ ngừng hoặc lưu trữ deployment cũ sau khi người phụ trách xác nhận dữ
   liệu, đăng nhập, API nội dung, Zoom và chức năng chuyển workbook hoạt động
   trên hệ thống mới.

## Tiêu chí nghiệm thu

1. Mở `https://hoctruongsinhhoc.ddns.net` hiển thị giao diện React; các
   route SPA tải trực tiếp và tải lại trang không trả lỗi 404 từ proxy.
2. Các API `/api/*` được chuyển tới Strapi và không trả nội dung HTML của
   frontend; route `/converter-api/*` chỉ tới service Python nội bộ.
3. Tính năng chuyển workbook xuất hiện tại `/admin/converter` và chỉ admin
   đã xác thực sử dụng được. Người chưa đăng nhập và tài khoản thường bị
   từ chối ở API phía máy chủ.
4. Tạo tài khoản qua đăng ký không cho phép tự gán quyền admin. Việc thu hồi
   hoặc hết hạn token chặn các request converter tiếp theo.
5. Tài khoản admin bootstrap phải đổi mật khẩu tạm trước khi sử dụng API bảo
   vệ; token ban đầu bị thu hồi sau khi đổi mật khẩu.
6. Trình duyệt không cần và không nhận API key bí mật của Strapi hoặc bí mật
   service-to-service. Các request giả mạo role không cấp quyền.
7. Một PostgreSQL service được dùng; dữ liệu Strapi và converter được sở hữu
   riêng, có migration/backup và không ghi đè schema của nhau.
8. Converter tiếp tục đạt toàn bộ tiêu chí workbook trong
   [đặc tả tạo workbook](./ENROLLMENT_EXCEL_SPEC.md) và các giới hạn bảo mật
   trong [đặc tả ứng dụng](./ENROLLMENT_WEB_SPEC.md).
9. Database, uploads và template còn nguyên sau khi thay container hoặc
   build lại image; có thể khôi phục từ bản sao lưu đã tạo.
10. Chỉ Caddy publish cổng công khai; PostgreSQL, Strapi và converter không
   truy cập trực tiếp từ Internet.
11. Kiểm thử tích hợp xác minh đăng nhập, quyền admin/người dùng, nội dung
    CMS, media, điều kiện hiển thị lớp/Zoom, tải template, tạo/tải workbook,
    dọn tác vụ và rollback.
12. Lưu lượng có thể chuyển sang stack mới và quay lại stack cũ mà không mất
    dữ liệu hoặc làm hỏng volume.

## Ngoài phạm vi

- Viết lại giao diện React hoặc bộ xử lý workbook chỉ để đồng nhất ngôn ngữ.
- Lưu nội dung workbook, ảnh hoặc mật khẩu dạng rõ trong PostgreSQL.
- Cho phép người dùng công khai truy cập chức năng converter.
- Xóa dữ liệu, repo hoặc volume cũ trước khi xác minh và có bản sao lưu.
