# TasteVerse — Đài Loan, trải nghiệm cuộn dọc

- Trang mặc định nối phần mở đầu, câu chuyện nước dùng và Taste Lab trong một hành trình cuộn dọc. Dùng thanh điều hướng để đến thẳng Câu chuyện hoặc Taste Lab.
- Chạy `npm run dev`, hoặc `npm run build` rồi `npm run preview` để trình chiếu bản đã biên dịch.
- Phiên bản khám phá các món ăn ban đầu vẫn ở `?view=explorer` bằng cách nhập đường dẫn trực tiếp.
- Ảnh điện ảnh và lớp builder nằm trong `public/assets/editorial/`. Cảnh tách nguyên liệu dùng tài nguyên gốc trong `public/assets/foods/beef-noodles` (các bản cắt viền alpha trong editorial/layers).
- Video mở đầu đã tích hợp. Clip scrub được đặt tại `public/assets/dishes/beef-noodle/scrub.mp4`; web tự dùng video nếu tải được và dùng bộ layer khi thiếu file hoặc lỗi media.

# TasteVerse 食界

```
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/
```

- Đổi ngôn ngữ trực tiếp bằng VI / 繁體. Giỏ món lưu bằng `localStorage`, giữ nguyên giá và số lượng khi đổi ngôn ngữ.

## Thêm / sửa món từ ảnh sheet 3×3 (không cần sửa engine)
1. Đặt sheet PNG nền trong suốt vào `assets-src/<id>.png` (lưới 3×3, ô 0–8 đánh số trái→phải, trên→dưới).
2. Khai báo món trong `scripts/sheets.json`: tên file layer ↔ ô (`cell`), vị trí/kích thước trên canvas (`w`, `cx`, `cy`). Ô có 2 mảnh thì dùng `pick` (0 = mảnh trên).
3. Thêm object món vào `src/data/foods.json`: tên, mô tả, `layers` có `id` trùng tên file, `explode` (độ bay khi bung), `hotspot.x` > 0.5 nếu nhãn nằm bên phải.
4. Chạy `python scripts/cut-sheets.py <id>` (cần Python + pillow, numpy, scipy). Script xuất:
   - `public/assets/foods/<id>/<tên>.webp`: layer canvas 1200×1200
   - `public/assets/foods/<id>/complete.webp` và `thumbnail.webp`
   - `public/assets/foods/<id>/parts/<tên>.webp`: ảnh cắt sát từng nguyên liệu

   Script cũng tự điền `bounds` và vị trí `hotspot` vào `foods.json`.
5. Cần chỉnh độ bay khi bung thì sửa `explode` trong `foods.json`. Cần chỉnh kích thước hay vị trí thì sửa `sheets.json` rồi chạy lại bước 4.

Layer nào thiếu hoặc lỗi sẽ tự chuyển sang `placeholder/<layer>.svg`, rồi sang hình dự phòng; badge DEMO hiện khi còn dùng placeholder. Tạo lại placeholder SVG: `npm run placeholders`.

## Taste Lab — Thực đơn & Tự phối món

Giao diện nằm trong `src/components/TasteMenu.tsx`, dữ liệu món và công thức trong `src/data/tasteMenu.ts`, bố cục chung trong `src/styles/journey.css`.

- Sáu video tách lớp gốc đã được tối ưu thành clip xuôi và clip ngược. Bản gốc trong thư mục dự án được giữ lại; frontend đọc các bản tối ưu.
- Chế độ Khám phá dùng nút Tách lớp nguyên liệu / Gom lại ngay dưới khung món. Chọn nhãn để đọc chi tiết. Dùng Escape để đóng hoặc gom lớp, và phím mũi tên trái/phải để đổi món khi đang tương tác với Taste Lab.
- Tab Tự phối nguyên liệu: hiện có ba bộ minh họa (mì bò, cơm thịt kho, tiểu long bao). Kéo thả bằng chuột, chạm hoặc click để thêm, nút X để gắp ra. Mì bò có lựa chọn nước dùng. Ba món còn lại có nhãn Bản tiêu chuẩn và nút Tự phối được vô hiệu hóa.
- Giá tùy phối là giá nền + các nguyên liệu đã chọn; các sợi mì và loại thịt kho thay nhau trong nhóm tương ứng. Giá món nguyên bản giữ nguyên.

### Quy ước file video và hình ảnh mới

| Món | ID | Clip tách lớp gốc hiện tại |
| --- | --- | --- |
| Mì bò | beef-noodle | cải tiến mì bò.mp4 |
| Tiểu long bao | xiao-long-bao | tiểu long bao.mp4 |
| Cơm thịt kho | lu-rou-fan | cơm thịt kho.mp4 |
| Trà sữa | bubble-tea | trà sữa.mp4 |
| Gà chiên | salt-pepper-chicken | gà rán .mp4 |
| Đá bào xoài | mango-ice | xoài.mp4 |

Mỗi thư mục public/assets/dishes/<id>/ có assembled.webp (khung đầu), exploded.webp (khung cuối), explode.mp4 (xuôi), implode.mp4 (ngược). Nên dùng MP4 H.264 yuv420p, nền đen, 16:9, không chữ và có faststart. Giữ bộ scrub của phần mở đầu riêng.

Các clip chuyển cặp món đặt tại public/assets/dishes/transitions/transition_<id-từ>_to_<id-đến>.mp4. Ví dụ transition_beef-noodle_to_lu-rou-fan.mp4. Website tự kiểm tra file; khi chưa có hoặc lỗi, dùng fade/zoom giữa ảnh món, không cần sửa logic. Chạy lại npm run build nếu đang dùng Vite preview.

Ảnh nguyên liệu PNG/WebP alpha nên cắt sát vật thể, mỗi nguyên liệu một file. Thêm công thức mới trong recipes của src/data/tasteMenu.ts (đường dẫn ảnh, giá, x/y phần trăm, chiều rộng, z-index; có thể khai báo nhóm chỉ chọn một). Ảnh cơm thịt kho đã cắt từ sheet PNG của người dùng. Để thay đổi các nhãn trên clip, chỉnh các điểm y/x trong callouts theo khung video cuối.

## Bản đồ địa hình trong Cẩm nang

- Bản đồ mở tại `#field-map`, dùng ảnh ngang gốc 1774 × 887 px và được tích hợp vào cả hai bản ngôn ngữ của Cẩm nang.
- Chỉnh vị trí bốn thành phố trong `CITY_COORDINATES` ở `public/field-terrain.js`. Giá trị `x` và `y` tính theo phần trăm từ góc trên trái của toàn bộ ảnh. Các điểm phụ nằm trong `SECONDARY_COORDINATES`.
