# Đặc tả quản lý cấp học viên

## Mục đích

Quy định luồng đề nghị lên cấp và thao tác đưa học viên về thành viên thường
(cấp 0) trong portal quản trị.

## Đối tượng và quyền

- Giảng huấn được phân công có thể gửi đề nghị lên cấp cho học viên thuộc lớp
  được phân công theo quy tắc hiện hành.
- BQL/Admin có thể xem, duyệt hoặc từ chối đề nghị lên cấp.
- BQL/Admin có thể đưa học viên cấp 1, 2, 3 hoặc 4 trực tiếp về thành viên
  thường (cấp 0).
- Quyền hạ cấp và giới hạn tác động lên tài khoản phải giống quy tắc hiện có
  khi BQL/Admin thay đổi vai trò/cấp học: không được tự thay đổi tài khoản của
  mình; BQL không được thay đổi tài khoản BQL/Admin.
- Mọi quyền phải được xác thực ở phía Strapi; dữ liệu client không phải bằng
  chứng phân quyền.

## Đề nghị và duyệt lên cấp

- Thành viên thường được xem là cấp 0; đề nghị đầu tiên lên cấp 1.
- Học viên được đề nghị lên cấp kế tiếp, tối đa đến cấp 4.
- Đề nghị được lưu ở trạng thái chờ duyệt; việc gửi đề nghị không tự thay đổi
  vai trò hoặc cấp học viên.
- Tab **Xét lên cấp** chỉ liệt kê đề nghị đang chờ: BQL/Admin xem mọi đề nghị
  đang chờ; giảng huấn chỉ xem các đề nghị do mình gửi đang chờ.
- Sau khi được duyệt, bị từ chối, hoặc tự động từ chối do cấp được đặt lại về
  0, đề nghị biến mất khỏi tab. Không xóa bản ghi đề nghị đã xử lý.
- Khi duyệt, cấp hiện tại của học viên phải còn khớp với cấp gốc của đề nghị.
  Nếu cấp đã thay đổi, backend từ chối duyệt và không đổi cấp học viên.
- Chỉ BQL/Admin được duyệt hoặc từ chối đề nghị.

## Nhật ký audit thay đổi cấp

- Mỗi lần cấp học thực sự thay đổi trong dải 0–4 phải tạo một bản ghi audit
  riêng, bao gồm: học viên, cấp trước, cấp sau, người thực hiện, thời điểm và
  nguồn thay đổi.
- Nguồn thay đổi phân biệt tối thiểu: duyệt đề nghị lên cấp, đưa về cấp 0 và
  BQL/Admin chỉnh vai trò hoặc cấp trực tiếp.
- Cấp của thành viên thường là 0; cấp của học viên lấy từ `studentLevel`.
- Ghi audit khi duyệt đề nghị thành công, khi đưa học viên về cấp 0, và khi
  BQL/Admin dùng chỉnh sửa vai trò/cấp để thực sự đổi cấp. Không tạo bản ghi
  đổi cấp khi đề nghị bị từ chối hoặc khi thao tác không làm thay đổi cấp.
- Tạo bản ghi audit cùng transaction với thao tác thay đổi cấp để không ghi
  nhận thành công thiếu audit hoặc ghi audit cho thay đổi thất bại.
- Bản ghi audit được giữ lại để truy vết, không hiển thị trong tab **Xét lên
  cấp** và không yêu cầu thêm giao diện xem audit trong phạm vi này.

## Đưa học viên về cấp 0

- Trong quản lý người dùng, BQL/Admin có thao tác riêng **Đưa về cấp 0** cho
  tài khoản học viên cấp 1–4.
- Thao tác mở bước xác nhận nêu rõ học viên sẽ trở thành thành viên thường và
  không còn cấp học viên.
- Sau khi xác nhận, thay đổi được áp dụng ngay, không tạo yêu cầu chờ duyệt:
  `roleName` chuyển thành vai trò thành viên thường (`user`) và `studentLevel`
  được xóa/đặt `null`.
- Tài khoản thành viên thường không có thao tác này.
- Khi đưa về cấp 0, mọi đề nghị lên cấp đang chờ của học viên đó tự chuyển sang
  trạng thái từ chối. Ghi người duyệt là BQL/Admin thực hiện thao tác, thời điểm
  xử lý và lý do hệ thống: **Cấp học đã được đặt lại về cấp 0.**
- Thao tác đưa về cấp 0 tạo audit thay đổi cấp từ cấp hiện tại về 0.
- Phiên đăng nhập hiện có của tài khoản được vô hiệu hóa theo cơ chế
  `tokenVersion` hiện hành khi thay đổi vai trò/cấp học.
- Không xóa hoặc sửa dữ liệu đăng ký lớp, điểm danh, hay các đề nghị xét cấp đã
  hoàn tất.
- Nếu thao tác không thành công, giao diện báo lỗi rõ ràng và không hiển thị
  thành công giả.

## Phạm vi không bao gồm

- Hạ cấp từng bậc hoặc chọn cấp đích khác cấp 0.
- Yêu cầu hạ cấp chờ duyệt.
- Xóa tài khoản, dữ liệu đăng ký lớp hoặc lịch sử điểm danh.
- Thay đổi tiêu chí chuyên môn để đề nghị lên cấp.

## Tiêu chí nghiệm thu

1. Thành viên thường (cấp 0) có thể được đề nghị lên cấp 1; việc đề nghị vẫn
   chờ BQL/Admin duyệt.
2. BQL/Admin thấy thao tác **Đưa về cấp 0** trên tài khoản học viên cấp 1, 2, 3
   và 4; không thấy thao tác này trên tài khoản thành viên thường.
3. Hủy xác nhận không thay đổi tài khoản hoặc đề nghị nào.
4. Xác nhận hạ cấp đặt vai trò thành `user`, xóa `studentLevel` và vô hiệu hóa
   phiên cũ; thay đổi áp dụng ngay.
5. Đề nghị lên cấp đang chờ của học viên bị đặt về cấp 0 được chuyển sang từ
   chối, lưu người xử lý, thời điểm và lý do hệ thống đã quy định.
6. Đề nghị đã duyệt/từ chối và dữ liệu lớp/điểm danh không bị thay đổi bởi thao
   tác hạ cấp.
7. Người không có quyền BQL/Admin không thể gọi API hạ cấp; BQL không thể tác
   động lên tài khoản BQL/Admin; không ai có thể tự hạ cấp tài khoản của mình.
8. Nếu cấp học hiện tại đã thay đổi kể từ khi đề nghị lên cấp được tạo, duyệt
   đề nghị cũ bị từ chối và không làm thay đổi vai trò/cấp.
9. Tab **Xét lên cấp** chỉ hiển thị đề nghị đang chờ theo quyền xem; đề nghị đã
   xử lý biến mất khỏi tab nhưng không bị xóa khỏi dữ liệu.
10. Mỗi thay đổi cấp thực tế qua duyệt đề nghị, đưa về cấp 0 hoặc chỉnh trực
    tiếp được ghi một audit với cấp trước/sau, người thực hiện, thời điểm và
    nguồn thay đổi.
11. Từ chối đề nghị hoặc thao tác thất bại không tạo audit thay đổi cấp; dữ
    liệu cấp và audit được cập nhật nguyên tử.

