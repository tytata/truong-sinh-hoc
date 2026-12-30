# Đặc tả quản lý thông báo

## Mục đích

Quy định việc tạo, theo dõi, gỡ công bố và tự hết hạn thông báo trong portal.
Đặc tả này bổ sung cho [đặc tả tích hợp hệ thống](./apps/converter/SYSTEM_INTEGRATION_SPEC.md).

## Đối tượng và quyền

- BQL/Admin: tạo và xem toàn bộ thông báo; gỡ công bố thông báo đã phát hành.
- Thành viên: chỉ xem thông báo đã phát hành, chưa hết hạn và phù hợp nhóm nhận,
  cấp học.
- Khách vãng lai: chỉ xem thông báo công khai đã phát hành và chưa hết hạn.
- Mọi thao tác quản lý được xác thực ở phía Strapi; dữ liệu trình duyệt không
  được dùng làm bằng chứng phân quyền.

## Giao diện quản lý

Khu vực quản trị có một tab **Quản lý thông báo** dành cho BQL/Admin. Tab này
hiển thị danh sách thông báo làm nội dung chính; không tách thành tab soạn riêng.
Danh sách có dạng bảng trên màn hình rộng và dạng card trên màn hình nhỏ, gồm
các thông báo đã phát hành, nháp, đã hết hạn hoặc đã gỡ công bố.

Đầu danh sách có nút **Soạn thông báo**. Nút này mở form soạn hiện có trong
dialog. Tab **Thông báo** dành cho người nhận không thay đổi.

Danh sách có các thông tin:

- Tiêu đề và nhóm người nhận/cấp học.
- Trạng thái: nháp, đang phát hành, đã hết hạn hoặc đã gỡ.
- Thời điểm phát hành và hạn hết hạn (nếu có).
- Hành động theo dòng: **Chỉnh sửa** và **Gỡ công bố** cho thông báo đang phát
  hành; **Xem nội dung** cho thông báo đã gỡ.

Màu nền của hàng trong bảng và card thể hiện trạng thái, theo cùng bảng màu
quản lý lớp:

- **Nháp**: trắng (`#ffffff`).
- **Đang phát hành**: xanh nhạt (`#e8f5e9`).
- **Đã hết hạn** và **Đã gỡ**: xám nhạt (`#eeeeee`), tương tự lớp đã hoàn tất
  hoặc đã đóng. Nhãn trạng thái vẫn hiển thị để phân biệt hai trạng thái.

**Xem nội dung** mở dialog chỉ đọc với tiêu đề và nội dung đầy đủ của thông báo
đã gỡ. Dialog không cung cấp thao tác sửa hoặc phát hành lại.

Trong form soạn và sửa thông báo:

- Hai dropdown lọc người nhận theo cấp học được đặt dưới tiêu đề nhóm
  **Giới hạn cấp học (không bắt buộc)**.
- Nhãn dropdown là **Cấp học từ** và **Cấp học đến**; mỗi dropdown có lựa chọn
  **Không giới hạn**.
- Hướng dẫn cho biết hai giá trị xác định khoảng cấp dùng để lọc người nhận;
  chọn **Không giới hạn** nếu không cần giới hạn cấp học.
- Trên màn hình rộng, hai dropdown nằm cùng hàng và chia đều chiều rộng khả
  dụng; trên màn hình hẹp, chúng xếp dọc và mỗi dropdown chiếm toàn bộ chiều
  rộng khả dụng.

Hạn hết hạn nhập theo múi giờ `Asia/Ho_Chi_Minh` (UTC+7). Thông báo không đặt
hạn được hiển thị là không có hạn; không tự gỡ theo một thời lượng mặc định.

## Chỉnh sửa thông báo

- BQL/Admin có thể chỉnh sửa thông báo đang phát hành, chưa hết hạn.
- Form sửa mở từ hành động trên dòng và được điền sẵn dữ liệu hiện tại.
- Có thể sửa toàn bộ trường trong form soạn: tiêu đề, nội dung, hạn hết hạn,
  nhóm nhận, giới hạn cấp học, lớp liên quan và tùy chọn công khai.
- Thay đổi được áp dụng ngay khi lưu; trạng thái phát hành và thời điểm phát
  hành được giữ nguyên.
- Lịch sử đọc được giữ lại. Thay đổi nhóm nhận/cấp học áp dụng ngay theo quy
  tắc lọc hiện hành.
- Hạn hết hạn sau khi sửa, nếu có, phải là thời điểm hợp lệ trong tương lai;
  lỗi xác thực thì không lưu thay đổi.
- Thông báo nháp, đã hết hạn hoặc đã gỡ chỉ xem được, không có hành động sửa.

## Trạng thái và vòng đời

- **Nháp**: chưa phát hành; không hiển thị cho thành viên hoặc khách vãng lai.
- **Đang phát hành**: đã phát hành và chưa tới hạn hết hạn, hoặc không đặt hạn.
- **Đã hết hạn**: đã phát hành và thời điểm hiện tại bằng hoặc sau hạn hết hạn.
  Trạng thái này được tính tự động, không cần admin gỡ thủ công.
- **Đã gỡ**: BQL/Admin chủ động gỡ công bố.

Khi thông báo hết hạn hoặc được gỡ:

- Thông báo không còn xuất hiện trong danh sách thành viên hoặc danh sách công
  khai.
- API đánh dấu đã đọc không chấp nhận thông báo đã hết hạn hoặc đã gỡ.
- Bản ghi thông báo và lịch sử đọc được giữ nguyên; đây không phải thao tác xóa.
- Thông báo hết hạn vẫn xuất hiện trong danh sách quản lý với trạng thái **Đã
  hết hạn**; thông báo được gỡ vẫn xuất hiện với trạng thái **Đã gỡ**.

Gỡ công bố có hiệu lực ngay trên API và giao diện, không chỉ ẩn nút hoặc ẩn mục
trên trang hiện tại.

## Hạn hết hạn

- Khi soạn thông báo, BQL/Admin có thể đặt hạn hết hạn; trường này không bắt buộc.
- Thời điểm nhập được diễn giải theo `Asia/Ho_Chi_Minh` (UTC+7) và lưu theo
  thời điểm có múi giờ rõ ràng, không phụ thuộc múi giờ máy khách hoặc máy chủ.
- Nếu có hạn, hạn phải là thời điểm hợp lệ trong tương lai khi phát hành.
- Thông báo có hạn được xem là hết hạn ngay khi thời điểm hiện tại bằng hoặc sau
  hạn.
- Không đặt hạn nghĩa là thông báo tiếp tục phát hành cho đến khi BQL/Admin chủ
  động gỡ.
- Tất cả API dành cho thành viên và khách công khai phải áp dụng cùng quy tắc
  hết hạn. Không được dựa riêng vào tác vụ nền để ẩn thông báo.

## Phạm vi không bao gồm

- Xóa vĩnh viễn thông báo hoặc lịch sử đọc.
- Chỉnh sửa thông báo nháp, đã hết hạn hoặc đã gỡ.
- Lên lịch phát hành trong tương lai.
- Tự đặt hạn mặc định khi BQL/Admin không nhập hạn.

## Tiêu chí nghiệm thu

1. BQL/Admin có thể xem danh sách quản lý gồm thông báo đang phát hành, nháp,
   hết hạn và đã gỡ.
2. Người không có quyền BQL/Admin không thể dùng API quản lý hoặc gỡ thông báo.
3. BQL/Admin có thể gỡ công bố thông báo đang phát hành; thông báo bị ẩn khỏi
   API thành viên và khách công khai ngay sau thao tác.
4. Gỡ công bố giữ lại nội dung thông báo và lịch sử đọc.
5. BQL/Admin có thể đặt hoặc bỏ trống hạn hết hạn khi soạn thông báo.
6. Hạn hợp lệ được nhập theo UTC+7; thời điểm không hợp lệ hoặc đã qua bị từ
   chối khi phát hành.
7. Khi hạn tới, thông báo bị ẩn khỏi API thành viên và khách công khai, không
   được đánh dấu đã đọc, nhưng vẫn xem được trong danh sách quản lý với trạng
   thái **Đã hết hạn**.
8. Thông báo không có hạn vẫn hiển thị cho đúng đối tượng cho đến khi được gỡ.
9. Danh sách quản lý phân biệt được thông báo đã hết hạn với thông báo đã gỡ.
10. BQL/Admin chỉ có một tab **Quản lý thông báo** chứa danh sách; nút **Soạn
    thông báo** mở form trong dialog.
11. Danh sách quản lý hiển thị dạng bảng/card theo kích thước màn hình và có
    hành động gỡ công bố trên từng thông báo đang phát hành.
12. Thông báo đang phát hành, chưa hết hạn có hành động sửa; các trạng thái
    nháp, đã hết hạn và đã gỡ không có hành động này.
13. Form sửa được điền sẵn toàn bộ trường và khi lưu áp dụng ngay, giữ thời điểm
    phát hành cùng lịch sử đọc.
14. Thông báo đang phát hành không thể lưu nếu hạn mới không hợp lệ hoặc đã qua;
    khi lỗi, dữ liệu hiện có không bị thay đổi.
15. BQL/Admin có thể mở và đọc nội dung thông báo đã gỡ trong dialog chỉ đọc;
    không có thao tác sửa hoặc phát hành lại.
16. Form soạn và sửa hiển thị rõ nhóm giới hạn cấp học, nhãn **Cấp học từ**,
    **Cấp học đến** và hướng dẫn về lựa chọn **Không giới hạn**; quy tắc lọc
    người nhận không thay đổi.
17. Hai dropdown cấp học chia đều chiều rộng trên màn hình rộng; trên màn hình
    hẹp, mỗi dropdown xếp thành hàng riêng và chiếm toàn bộ chiều rộng.
18. Hàng bảng và card thông báo dùng màu nền theo trạng thái: nháp trắng, đang
    phát hành xanh nhạt, đã hết hạn và đã gỡ xám nhạt; nhãn trạng thái vẫn hiển
    thị.
