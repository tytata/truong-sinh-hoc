# Đặc tả quản lý lớp học

## Mục đích

Quy định giao diện và nghiệp vụ quản lý lớp trong khu vực portal dành cho
BQL/admin. Đặc tả bổ sung cho [đặc tả tích hợp hệ thống](./apps/converter/SYSTEM_INTEGRATION_SPEC.md).

## Đối tượng

- BQL và admin: tạo, xem, sửa, công bố, đóng và xóa lớp.
- Giảng huấn: xem các lớp được phân công nhưng không quản lý cấu hình lớp.
- Học viên: xem lớp được phép theo cấp và trạng thái đăng ký.
- Khách công khai: chỉ xem lớp công khai khi chức năng hiện có cho phép.

Không sử dụng dữ liệu `localStorage` làm bằng chứng phân quyền. Mọi thao tác
được xác thực lại ở phía Strapi.

## Cấu trúc trang

Tab **Quản lý lớp** hiển thị danh sách theo dạng bảng trên màn hình rộng và
dạng card trên màn hình nhỏ.

Giao diện gồm:

- Nút **Tạo lớp mới** ở đầu trang.
- Bộ lọc năm, mặc định năm hiện tại.
- Bộ lọc cấp: tất cả, Cấp 1, Cấp 2, Cấp 3, Cấp 4.
- Bộ lọc trạng thái.
- Ô tìm kiếm theo tên lớp.
- Danh sách cột: trạng thái, tên lớp, cấp, hạn cuối đăng ký, thời gian diễn ra,
  giảng huấn và thao tác.
- Hành động theo từng dòng: xem/sửa, công bố/hủy công bố, đóng hoặc xóa.
- Khoảng ngày lớp diễn ra hiển thị theo `dd/MM/yyyy – dd/MM/yyyy`.
- Cột hạn đăng ký trong bảng quản lý lớp có tiêu đề **Hạn cuối đăng ký đến**;
  giá trị hiển thị theo `HH:mm dd/MM/yyyy` trong múi giờ UTC+7
  (`Asia/Ho_Chi_Minh`), không có tiền tố “Đến”.

Năm dữ liệu được xác định theo `date_start`; năm mặc định khi mở trang là năm
hiện tại. Danh sách năm phải bao gồm năm hiện tại và các năm có lớp trong
dữ liệu. Sau khi tạo lớp thành công, danh sách chuyển tới năm của `date_start`
của lớp vừa lưu và xóa bộ lọc cấp, trạng thái, từ khóa để lớp mới hiển thị.
Nếu lưu thất bại, dialog tạo lớp vẫn mở và hiển thị lỗi để người dùng sửa hoặc
thử lại.

Các định dạng ngày giờ hiển thị phải nhất quán ở bảng quản lý lớp, danh sách
lớp dành cho thành viên và phần thông tin tham gia lớp:

- Ngày bắt đầu/kết thúc lớp: `dd/MM/yyyy – dd/MM/yyyy`.
- Hạn cuối đăng ký trong danh sách lớp dành cho thành viên và phần thông tin
  tham gia: `HH:mm:ss dd/MM/yyyy`, định dạng và diễn giải theo
  `Asia/Ho_Chi_Minh` (UTC+7), không phụ thuộc múi giờ của trình duyệt/thiết bị.
- Riêng cột hạn cuối đăng ký trong bảng quản lý lớp: `HH:mm dd/MM/yyyy`, không có
  tiền tố “Đến”.
- Ô nhập và sửa hạn cuối đăng ký dùng cùng quy ước UTC+7; API lưu thời điểm có múi
  giờ rõ ràng, không làm thay đổi thời điểm khi client/server chạy ở múi giờ
  khác nhau.

## Giao diện dự kiến

```text
Quản lý lớp                                   [+ Tạo lớp mới]

Năm: [2026 ▾]  Cấp: [Tất cả ▾]  Trạng thái: [Tất cả ▾]  [Tìm kiếm...]

┌───────────────────────────────────────────────────────────────────────────┐
│ Trạng thái      │ Tên lớp       │ Cấp │ Hạn cuối đăng ký đến │ Diễn ra       │  │
├───────────────────────────────────────────────────────────────────────────┤
│ 🟩 Công bố      │ Sơ cấp khóa X │ 1   │ 23:59 20/01/2026 │ 21/01/2026–30/03/2026 │ Sửa │
│ 🟨 Đang diễn ra │ Trung cấp X   │ 2   │ 23:59 10/02/2026 │ 11/02/2026–30/04/2026 │ Sửa │
│ ⬜ Đã hoàn tất  │ Cấp 3 khóa X  │ 3   │ Cộng đồng Hòa Trường │ ... │ Sửa │
└───────────────────────────────────────────────────────────────────────────┘
```

## Trạng thái lớp

Mỗi lớp có một trong các trạng thái sau:

- `draft`: nháp, chưa công bố.
- `published`: đã công bố và đang trong thời gian nhận đăng ký.
- `in_progress`: hết hạn đăng ký hoặc đã tới thời gian bắt đầu lớp.
- `completed`: đã qua thời gian kết thúc lớp.
- `closed`: admin chủ động đóng lớp; trạng thái này ưu tiên với trạng thái tự động.

Màu sắc:

- Xanh nhạt: lớp đã công bố và đang nhận đăng ký.
- Vàng nhạt: lớp đang diễn ra.
- Xám: lớp đã hoàn tất hoặc đã đóng.
- Trắng: lớp nháp chưa công bố.

Trạng thái không chỉ được tính ở giao diện React. Backend phải có cơ chế cập
nhật định kỳ hoặc tính trạng thái khi đọc dữ liệu.

## Luồng trạng thái

```text
Lưu nháp
  -> Công bố
  -> Đang nhận đăng ký
  -> Hết thời gian đăng ký
  -> Đang diễn ra
  -> Hết thời gian kết thúc
  -> Hoàn tất

Nháp/Công bố/Đang diễn ra
  -> Admin đóng
  -> Đã đóng
```

Quy tắc chuyển:

- Lớp tự chuyển từ công bố sang đang diễn ra khi hết hạn đăng ký.
- Lớp tự chuyển từ đang diễn ra sang hoàn tất khi tới thời gian kết thúc.
- Thời gian kết thúc được lấy từ `date_end` kết hợp `time_end`.
- Nếu chưa có hoặc hết hạn đăng ký thì không có cửa sổ đăng ký.
- Lớp đã hoàn tất, đã đóng hoặc ở trạng thái nháp không nhận đăng ký mới.
- Backend có cơ chế tự động đồng bộ trạng thái theo thời gian.
- BQL/Admin có nút chuyển trạng thái thủ công để khôi phục hoặc sửa trạng thái
  khi tác vụ tự động bị lỗi hoặc dữ liệu thời gian chưa đồng bộ.

## Trạng thái lớp và quyền xem thông tin Zoom

Ở danh sách lớp dành cho học viên, nhãn trạng thái phải dựa trên trạng thái
vòng đời của lớp, không suy ra chỉ từ `active`. `active = false` chỉ cho biết
lớp không nhận đăng ký mới, không đồng nghĩa lớp đã đóng. Nhãn tương ứng:

- `published`: Đang nhận đăng ký.
- `in_progress`: Đang diễn ra.
- `completed`: Hoàn tất.
- `closed`: Đã đóng.

Học viên có đăng ký được duyệt chỉ xem được thông tin Zoom khi lớp ở trạng thái
`published` hoặc `in_progress`. Khi lớp `completed` hoặc `closed`, thông tin
Zoom không được trả về cho học viên, kể cả khi đăng ký trước đó đã được duyệt.
Backend phải kiểm tra trạng thái hiện tại ở API lấy thông tin tham gia; ẩn hoặc
khóa nút trên giao diện không thay thế việc kiểm tra phía server. Quy tắc này
không thay đổi quyền hiện có của BQL/admin và giảng huấn được phân công.

## Chuyển trạng thái thủ công

Màn hình quản lý lớp có nút **Chuyển trạng thái** hoặc menu thao tác tương ứng
trên từng dòng. Thao tác mở dialog riêng; trạng thái được chọn từ dropdown,
không nhập bằng văn bản tự do.

Các trạng thái được chuyển thủ công:

- `draft`
- `published`
- `in_progress`
- `closed`
- `completed`

Quy tắc chuyển thủ công:

- Chuyển sang `published` chỉ được thực hiện khi lớp đủ dữ liệu bắt buộc và
  nằm trong hoặc sẵn sàng cho cửa sổ công bố.
- Chuyển sang `in_progress` đóng đăng ký mới và giữ lớp ở trạng thái đang diễn ra.
- Chuyển sang `completed` đánh dấu kết thúc lớp và không nhận đăng ký mới.
- Chuyển sang `closed` dùng để đóng lớp do admin; trạng thái này không tự mở lại
  khi thời gian thay đổi.
- Chuyển về `draft` chỉ áp dụng khi lớp chưa có đăng ký hoặc lịch sử điểm danh.
- Chỉ BQL/Admin được thực hiện chuyển trạng thái thủ công.
- Mỗi thay đổi thủ công phải ghi lại người thực hiện, thời điểm và lý do.
- Nếu lý do trống, backend từ chối thao tác.
- Trạng thái thủ công không làm mất dữ liệu đăng ký hoặc điểm danh.
- Khi đã chuyển thủ công, cơ chế tự động không được tự ghi đè trạng thái
  `closed` trong bất kỳ trường hợp nào.
- Đối với `completed`, cơ chế tự động có thể đồng bộ lại trạng thái theo thời gian
  khi dữ liệu không còn mâu thuẫn, nhưng không được mở lại từ trạng thái đóng.

Khi thực hiện chuyển thủ công, giao diện hiển thị xác nhận gồm:

- Trạng thái hiện tại.
- Dropdown **Trạng thái mới** chỉ gồm các trạng thái hợp lệ.
- Trường nhập bắt buộc **Lý do chuyển trạng thái**.
- Cảnh báo nếu thao tác có thể khóa đăng ký hoặc đóng dữ liệu lịch sử.

Form **Sửa lớp** là thao tác riêng, dùng để chỉnh thông tin lớp như tên, cấp,
mô tả, lịch, link và giảng huấn. Form này không thay đổi trạng thái lớp.
Muốn đổi trạng thái, admin dùng thao tác **Chuyển trạng thái** để bảo đảm lý do
và lịch sử chuyển trạng thái luôn được ghi nhận.

## Dữ liệu lớp

Các trường hiện có:

- `title`
- `academicLevel`
- `meditationtype`
- `meeting_link`
- `meeting_id`
- `meeting_passcode`
- `meeting_desc`
- `time_start`
- `time_end`
- `date_start`
- `date_end`
- `active`
- `instructors`

Bổ sung trường:

- `registration_end`: hạn cuối nhận đăng ký.
- `community_registration_link`: link cộng đồng Hòa Trường.
- `status`: trạng thái vận hành của lớp.

`status` có thể lưu trong database hoặc được tính từ dữ liệu thời gian. Nếu lưu
trạng thái, cần cơ chế tự động đồng bộ sau khởi động và theo chu kỳ.

`registration_start` không còn là trường cấu hình cho lớp mới. Với lớp hiện có,
giá trị legacy (nếu có) không được dùng để giới hạn đăng ký; khi công bố lớp,
học viên đủ điều kiện được đăng ký ngay cho đến `registration_end`.

## Quy tắc theo cấp

- Cấp 1:
  - Có thể tham chiếu mẫu mô tả Sơ cấp hiện có.
  - Đăng ký trực tiếp qua portal.
  - Chỉ có một thời điểm cấu hình đăng ký: `registration_end`.
- Cấp 2:
  - Có thể tham chiếu mẫu mô tả Trung cấp hiện có.
  - Đăng ký trực tiếp qua portal.
  - Chỉ có một thời điểm cấu hình đăng ký: `registration_end`.
- Cấp 3:
  - Hiện chưa có mẫu mô tả riêng.
  - `community_registration_link` bắt buộc.
  - Không dùng đăng ký portal hoặc hệ thống duyệt đăng ký portal.
  - Mô tả lớp có thể nhập tự do hoặc để trống.
- Cấp 4:
  - Áp dụng quy tắc giống Cấp 3.
  - `community_registration_link` bắt buộc.

Chỉ tạo mẫu mô tả mới cho Cấp 3/Cấp 4 sau khi nội dung và quy trình được duyệt.
Không mã hóa cứng link cộng đồng Hòa Trường trong giao diện.

## Trường Link cộng đồng Hòa Trường

Form tạo/sửa cấp 3 hoặc cấp 4 phải có ô:

```text
Link cộng đồng Hòa Trường
```

Yêu cầu:

- Bắt buộc khi tạo hoặc sửa lớp Cấp 3/Cấp 4.
- Chỉ chấp nhận URL hợp lệ với scheme `http` hoặc `https`.
- Lưu riêng trên lớp, không dùng chung cấu hình toàn hệ thống.
- Ẩn hoặc không yêu cầu trong form Cấp 1/Cấp 2.
- Học viên Cấp 3/Cấp 4 mở link bằng tab mới thay vì tạo đăng ký portal.
- Không hiển thị link cho lớp chưa công bố.

## Form tạo/sửa

Form tạo và form sửa dùng cùng cấu trúc dữ liệu.

Trường bắt buộc:

- Tên lớp.
- Cấp lớp 1–4.
- Ngày/khoảng thời gian diễn ra.
- Link Zoom.

Trường bổ sung:

- Mô tả.
- Mã/phương thức thảo thiết.
- Zoom ID và passcode.
- Giảng huấn phụ trách.
- Hạn cuối đăng ký dạng ngày giờ.
- Link cộng đồng Hòa Trường dành cho Cấp 3/Cấp 4.

Form hỗ trợ:

- **Lưu nháp**.
- **Lưu và công bố**.
- **Lưu thay đổi**.
- Hủy bỏ thay đổi chưa lưu.

## Quy tắc kiểm tra

- `date_start` không được sau `date_end`.
- `time_start` không được sau `time_end` trong cùng ngày; trường hợp qua đêm
  cần được xác nhận riêng trong thiết kế.
- `registration_end` không được sau thời điểm bắt đầu lớp.
- Cấp 3/Cấp 4 phải có link cộng đồng hợp lệ.
- Cấp 1/Cấp 2 không bắt buộc link cộng đồng.
- Link Zoom bắt buộc cho tất cả lớp.
- Tên lớp sau khi loại bỏ khoảng trắng không được rỗng.

## Quy tắc danh sách và bộ lọc

- Mở trang mặc định lọc năm hiện tại.
- Khi chọn năm khác, danh sách chỉ hiển thị lớp có `date_start` thuộc năm đó.
- Nếu một lớp không có `date_start` hợp lệ, không xuất hiện trong bộ lọc năm.
- Các bộ lọc cấp, trạng thái và từ khóa tìm kiếm áp dụng đồng thời.
- Ngày lớp diễn ra hiển thị theo `dd/MM/yyyy – dd/MM/yyyy`.
- Cột hạn cuối đăng ký có tiêu đề **Hạn cuối đăng ký đến**; giá trị hiển thị theo
  `HH:mm dd/MM/yyyy`, không có tiền tố “Đến”, trong múi giờ
  `Asia/Ho_Chi_Minh` (UTC+7), độc lập với múi giờ thiết bị.
- Khi tạo lớp thành công, chọn năm của lớp mới và xóa bộ lọc cấp, trạng thái,
  từ khóa để lớp mới không bị ẩn khỏi danh sách.
- Khi tạo lớp thất bại, giữ dialog mở và hiển thị lỗi.
- Tên lớp và mô tả không được hiển thị đầy đủ khi quá dài; dùng ellipsis.
- Không hiển thị dữ liệu đăng ký hoặc điểm danh trong bảng quản lý lớp.

## Quy tắc xóa, đóng và giữ lịch sử

- Lớp chưa có đăng ký hoặc điểm danh có thể được xóa.
- Lớp đã có đăng ký, điểm danh hoặc dữ liệu tham gia khác chỉ được đóng, không
  được xóa dữ liệu lịch sử.
- Đóng lớp phải yêu cầu xác nhận.
- Khi đóng lớp:
  - `active = false`.
  - `publishedAt = null`.
  - `status = closed`.
- Lịch sử đăng ký và điểm danh được giữ nguyên.
- Xóa lớp khỏi thư viện danh sách chỉ được thực hiện khi backend xác nhận
  không còn dữ liệu liên quan.

## Quy tắc quyền

- Chỉ `bql` và `admin` được gọi API tạo/sửa/xóa/đóng/công bố lớp.
- Backend không tin role hoặc trạng thái gửi từ client.
- Giảng huấn chỉ xem lớp được phân công.
- Học viên không xem lớp chưa công bố trừ khi đã có đăng ký hợp lệ.
- Học viên Cấp 3/Cấp 4 chỉ xem link cộng đồng của lớp đã công bố.

## API đề xuất

Các API hiện có tiếp tục dùng `/api/portal/classes` và cần mở rộng payload:

```text
POST   /api/portal/classes
PUT    /api/portal/classes/:classId
DELETE /api/portal/classes/:classId
GET    /api/portal/classes
```

Payload tạo/sửa có thể gồm:

```json
{
  "title": "Tên lớp",
  "academicLevel": 3,
  "meeting_link": "https://...",
  "community_registration_link": "https://...",
  "meeting_id": "",
  "meeting_passcode": "",
  "meeting_desc": "",
  "registration_end": "2026-01-20T16:59:59.000Z",
  "date_start": "2026-01-21",
  "date_end": "2026-03-30",
  "time_start": "19:00:00",
  "time_end": "21:00:00",
  "active": true,
  "status": "published",
  "instructorIds": []
}
```

Các trường thời gian nên được chuẩn hóa ISO 8601 ở API. Thời điểm ví dụ trên
tương ứng UTC+7: hạn cuối đăng ký `20/01/2026 23:59:59`.

## Tiêu chí nghiệm thu

1. Tab quản lý lớp hiển thị danh sách, không hiển thị form toàn trang khi tải.
2. Danh sách lọc mặc định theo năm hiện tại.
3. Có thể lọc đồng thời theo năm, cấp, trạng thái và tên lớp.
4. Có nút tạo lớp và hành động sửa/xóa/đóng trên từng dòng.
5. Cấp 1 và Cấp 2 có thể dùng mẫu mô tả tương ứng.
6. Cấp 3 và Cấp 4 bắt buộc nhập link cộng đồng Hòa Trường.
7. Học viên Cấp 3/Cấp 4 được chuyển sang cộng đồng thay vì đăng ký portal.
8. Lưu nháp không công bố lớp.
9. Công bố lớp làm lớp xuất hiện cho học viên phù hợp cấp.
10. Hết hạn đăng ký tự chuyển lớp sang đang diễn ra.
11. Hết hạn lớp tự chuyển lớp sang hoàn tất.
12. Màu trạng thái khớp đúng state của lớp.
13. Mobile hiển thị card thay vì bảng nằm ngang khó dùng.
14. Lớp đã có đăng ký hoặc điểm danh được đóng nhưng giữ lịch sử.
15. BQL/admin không thể thao tác nếu không có quyền phía server.
16. URL cộng đồng không hợp lệ không được lưu.
17. Dữ liệu lớp thuộc các năm khác không được tải khi năm hiện tại được chọn.
18. BQL/Admin có thể chuyển trạng thái thủ công kèm lý do khi tác vụ tự động lỗi.
19. Tác vụ tự động không ghi đè trạng thái `closed` do admin chủ động đóng.
20. Việc chuyển trạng thái thủ công được ghi lại thời điểm và người thực hiện.
21. Ngày diễn ra lớp hiển thị `dd/MM/yyyy – dd/MM/yyyy` ở danh sách lớp và
    thông tin tham gia.
22. Chỉ có hạn cuối đăng ký; không có trường bắt đầu đăng ký trong form tạo/sửa.
23. Bảng quản lý lớp dùng tiêu đề cột **Hạn cuối đăng ký đến** và hiển thị giá trị
    theo `HH:mm dd/MM/yyyy` không có tiền tố “Đến”; danh sách thành viên và thông
    tin tham gia vẫn hiển thị `HH:mm:ss dd/MM/yyyy`. Tất cả dùng UTC+7 cố định.
24. Sau khi tạo lớp thành công, danh sách chuyển đến năm của lớp và bỏ bộ lọc
    có thể làm ẩn lớp vừa tạo.
25. Nếu tạo lớp thất bại, dialog không tự đóng và lỗi được hiển thị.
26. Danh sách lớp học viên hiển thị nhãn theo trạng thái vòng đời; `active=false`
    không tự động được diễn giải thành `closed`.
27. Học viên đã duyệt đăng ký không lấy được thông tin Zoom khi lớp đã
    `completed` hoặc `closed`, kể cả khi gọi API trực tiếp.

## Ngoài phạm vi

- Tự động tạo nội dung/mẫu mô tả Cấp 3 hoặc Cấp 4.
- Tích hợp đăng ký trực tiếp hoặc thanh toán qua cộng đồng Hòa Trường.
- Hiển thị lịch sử đăng ký/điểm danh trong bảng quản lý lớp.
- Tự động sao chép link hoặc mô tả sang các lớp khác.
