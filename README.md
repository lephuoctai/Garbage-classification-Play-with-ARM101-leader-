# Sort Duo 3D · Phân loại rác với SO-101 Leader

Hai người chơi điều khiển hai tay robot trong 30 giây để phân loại chai nhựa, giấy và sắt vụn trên băng chuyền. Chơi bằng bàn phím, hai tay SO-101 hoặc kết hợp cả hai.

![Hai tay robot và băng chuyền trong Sort Duo 3D](preview.png)

## Hình ảnh trong game

https://github.com/user-attachments/assets/dc1b3b3c-7e7a-40b5-a594-07254e5ae87c

https://github.com/user-attachments/assets/6adfadca-3ff8-48df-ada7-1c9ee3954561

| Chọn món trên băng chuyền | Đưa món về đúng thùng |
|:---:|:---:|
| [![Vòng ngắm xanh và cam báo món trong tầm gắp](docs/images/aim.png)](docs/images/aim.png) | [![Tay xanh giữ sắt vụn, tay cam giữ giấy](docs/images/sorting.png)](docs/images/sorting.png) |

Nhấn vào ảnh để xem toàn màn hình. Các ảnh minh họa được chụp trong game ở chế độ bàn phím.

## Chạy trên Windows

1. Cài Node.js 22 và Chrome hỗ trợ WebGL 2. Nếu dùng robot, cài thêm PowerShell 7 và kiểm tra lệnh `pwsh` có trong PATH.
2. Clone repo hoặc tải ZIP và giải nén toàn bộ thư mục.
3. Mở `Start.cmd` hoặc chạy `npm start`. Giữ cửa sổ máy chủ mở trong lúc chơi. Nếu trình duyệt chưa tự mở, truy cập [127.0.0.1:8042](http://127.0.0.1:8042).
4. Nhấn Space để chơi bằng bàn phím hoặc chọn **Điều khiển** để thiết lập cổng COM. Nhấn Ctrl+C trong cửa sổ máy chủ để dừng.

Thư viện 3D và mô hình đã có trong repo. Chỉ cần cài gói npm nếu muốn chạy kiểm thử. Có thể đặt biến môi trường `GAME_PS` thành đường dẫn đến `pwsh.exe` nếu PowerShell 7 nằm ngoài PATH.

## Chơi trong 30 giây

Đưa vòng ngắm đến gần món đồ. Khi thấy vòng màu của bạn bao quanh món đồ, đóng kẹp để lấy. Game chọn món gần tâm ngắm nhất trong bán kính 80 đơn vị. Đưa vòng ngắm vào thùng tương ứng rồi mở kẹp. Có thể gắp và thả ở mọi độ cao. Đúng được 1 điểm, thả sai mất món. Bảng điểm cho biết tay đang giữ gì.

| Người chơi | Di chuyển | Xoay cổ tay | Gắp và thả |
|---|---|---|---|
| Xanh | WASD | Q / E | F |
| Cam | Phím mũi tên | Dấu phẩy / dấu chấm | Enter |

Space bắt đầu hoặc chơi lại. Bàn phím sử dụng động học nghịch. Nếu một món vượt tầm với, chờ món tiếp theo. Có thể kết hợp một tay thật với một bàn phím.

## Sync hai tay SO-101

![Bảng điều khiển chọn cổng COM và đồng bộ hai tay SO-101](docs/images/controls.png)

Mỗi tay là một bộ điều khiển riêng. Cả hai chơi trên cùng màn hình, không gửi lệnh bám, di chuyển hoặc đổi torque. Chỉ dùng tay có thể di chuyển tự do. Không ép chặn, không cố xoay khớp đang giữ.

1. Đóng ứng dụng đang chiếm COM. Xem tư thế Sync trên thanh đầu trang rồi trở về điều khiển.
2. Trong Điều khiển, chọn hai cổng khác nhau cho Xanh và Cam. Đối chiếu dữ liệu từng bên khi di chuyển. Chờ đủ sáu giá trị mỗi tay.
3. Đặt hai tay tại mốc cuối hành trình. Nhìn từ trên, đế xoay theo chiều kim đồng hồ (+110°). Vai hạ về sau (−100°), khuỷu gập (+96,8°), cổ tay ngửa (−95°), xoay theo chiều kim đồng hồ nhìn từ kẹp về cổ tay (+162,8°), mở kẹp (+100°).
4. Giữ yên rồi chọn **Sync cả hai**. Cần 5 mẫu ổn định mỗi tay và hai mẫu cuối lệch tối đa 75 ms theo thời điểm trình duyệt nhận dữ liệu.
5. Đưa từng khớp của cả hai tay rời mốc từ 2 đến 90 độ. Giữ yên rồi chọn **Nhận chiều cả hai**. Cũng có thể hiệu chỉnh riêng từng bên. Bấm Xong, kiểm tra chiều chuyển động và mở kẹp trước khi bắt đầu. Game nhận đóng dưới 22° và mở từ 35°.
6. Hồ sơ lưu theo màu và số COM trong trình duyệt. Mốc 2D cũ không dùng lại được. Khi ngắt luồng, mất mẫu hơn 550 ms hoặc hai tay lệch hơn 150 ms, trận đấu tạm dừng. Game tự thử lại đúng COM cũ sau khoảng 1,5 giây. Nếu Windows đổi số cổng hoặc đổi robot, hãy chọn lại và Sync lại. Số cổng không xác thực danh tính thiết bị.

## Kỹ thuật và kiểm tra

Mô hình SO-101 của TheRobotStudio gồm `robot.urdf` và `assets/`. Xem [phiên bản nguồn](revision.txt) và [giấy phép Apache 2.0](LICENSE-SO101.txt). Three.js r180 và STLLoader nằm trong `vendor/` với [giấy phép MIT](vendor/LICENSE). Đọc ID 1–6 ở 1.000.000 baud, xác minh model 777 tại địa chỉ 3 rồi đọc vị trí tại 56. Tọa độ gắp lấy từ gripper_frame_link sau khi cập nhật chuỗi khớp.

Trên Windows với PowerShell 7 và Chrome, chạy `npm ci` rồi `npm test` để thử gói đọc và kiểm tra tầm với, gameplay, đồng bộ 12 khớp và tự kết nối lại bằng hai luồng giả lập. Cần thử với hai tay thật để xác minh thực tế chiều, độ trễ, ngưỡng kẹp, rút cáp và cắm lại.
