# Hướng dẫn thực hành: Pipeline dữ liệu thời tiết Open-Meteo

Tài liệu này hướng dẫn bạn xây dựng một pipeline dữ liệu nhỏ nhưng đầy đủ: lấy dữ liệu thời tiết thật từ Open-Meteo, xử lý dữ liệu theo từng bước, sau đó tạo báo cáo Excel có bảng và biểu đồ.

Sau khi hoàn thành, bạn sẽ có:

- Dữ liệu thô theo giờ ở `data/raw/weather_hourly.csv`.
- Dữ liệu đã tổng hợp ở `data/processed/`.
- Báo cáo Excel ở `outputs/open-meteo-weather-pipeline-demo.xlsx`.

Nguồn dữ liệu: <https://open-meteo.com/>

---

## 1. Pipeline này làm gì?

Pipeline đi qua ba giai đoạn chính của mô hình ETL:

```mermaid
graph TD
    A["Open-Meteo API"] --> B["Extract: tải dữ liệu thô"]
    B --> C["Transform: tổng hợp dữ liệu"]
    C --> D["Load: ghi CSV và tạo Excel"]
```

| Giai đoạn | Đầu vào | Đầu ra | Ý nghĩa |
| --- | --- | --- | --- |
| Extract | Open-Meteo API | `data/raw/weather_hourly.csv` | Tải dữ liệu thời tiết theo giờ. |
| Transform | CSV thô | `daily_weather_metrics.csv`, `city_weather_summary.csv` | Gom dữ liệu theo ngày và theo thành phố. |
| Load | CSV đã xử lý | Workbook Excel | Tạo báo cáo dễ xem bằng Excel hoặc LibreOffice. |

---

## 2. Chuẩn bị môi trường

Mở PowerShell tại thư mục gốc của dự án, tức thư mục chứa file `TUTORIAL.md`.

Tạo môi trường ảo:

```powershell
python -m venv .venv
```

Kích hoạt môi trường ảo:

```powershell
.\.venv\Scripts\Activate.ps1
```

Cài thư viện Python:

```powershell
pip install -r requirements.txt
```

Nếu bạn muốn tạo file Excel, máy cần có thêm Node.js để chạy script `scripts/build_weather_workbook.mjs`.

---

## 3. Cấu trúc thư mục cần biết

```text
data/
  raw/
    weather_hourly.csv
  processed/
    daily_weather_metrics.csv
    city_weather_summary.csv

outputs/
  open-meteo-weather-pipeline-demo.xlsx

scripts/
  build_weather_workbook.mjs

src/
  pipeline/
    config.py
    extract.py
    extract_step.py
    transform.py
    transform_step.py
    load.py
    main.py
```

Các file quan trọng:

| File | Vai trò |
| --- | --- |
| `src/pipeline/config.py` | Khai báo đường dẫn thư mục dữ liệu. |
| `src/pipeline/extract.py` | Gọi Open-Meteo API và ghi dữ liệu thô. |
| `src/pipeline/transform.py` | Đọc CSV theo chunk và tính các chỉ số tổng hợp. |
| `src/pipeline/load.py` | Ghi CSV đầu ra an toàn. |
| `src/pipeline/main.py` | Chạy toàn bộ pipeline bằng một lệnh. |
| `scripts/build_weather_workbook.mjs` | Tạo workbook Excel từ dữ liệu đã xử lý. |

---

## 4. Cách nhanh nhất: chạy toàn bộ pipeline

Nếu chỉ muốn tạo dữ liệu và báo cáo, chạy hai lệnh sau:

```powershell
python -m src.pipeline.main --past-days 31 --chunk-size 1000
node scripts/build_weather_workbook.mjs
```

Kết quả:

```text
data/raw/weather_hourly.csv
data/processed/daily_weather_metrics.csv
data/processed/city_weather_summary.csv
outputs/open-meteo-weather-pipeline-demo.xlsx
```

File Excel có trang tổng quan với bảng chỉ số và biểu đồ:

![Excel Weather Dashboard](assets/excel_weather_dashboard.png)

---

## 5. Chạy từng bước để hiểu pipeline

Phần này phù hợp khi bạn muốn quan sát dữ liệu thay đổi qua từng lớp.

### Bước 1: Extract

Lệnh sau tải dữ liệu thời tiết 31 ngày gần nhất cho 3 thành phố:

```powershell
python -m src.pipeline.extract_step --past-days 31 --cities ho_chi_minh ha_noi da_nang
```

Pipeline hiện hỗ trợ các city key:

- `ho_chi_minh`
- `ha_noi`
- `da_nang`

Sau khi chạy xong, dữ liệu thô nằm tại:

```text
data/raw/weather_hourly.csv
```

Các cột chính trong file thô:

| Cột | Ý nghĩa |
| --- | --- |
| `city` | Thành phố, ví dụ `ho_chi_minh`. |
| `timestamp` | Thời điểm ghi nhận theo giờ. |
| `temperature_2m` | Nhiệt độ ở độ cao 2m, đơn vị độ C. |
| `relative_humidity_2m` | Độ ẩm tương đối, đơn vị %. |
| `precipitation` | Lượng mưa trong giờ, đơn vị mm. |
| `wind_speed_10m` | Tốc độ gió ở độ cao 10m, đơn vị km/h. |

Ví dụ dữ liệu:

| city | timestamp | temperature_2m | relative_humidity_2m | precipitation | wind_speed_10m |
| --- | --- | ---: | ---: | ---: | ---: |
| ho_chi_minh | 2026-04-22T00:00 | 26.5 | 73 | 0.0 | 6.4 |
| ho_chi_minh | 2026-04-22T01:00 | 26.5 | 75 | 0.0 | 5.9 |
| ho_chi_minh | 2026-04-22T02:00 | 26.1 | 76 | 0.0 | 5.3 |

### Bước 2: Transform

Dữ liệu theo giờ thường khá dài. Với 31 ngày và 3 thành phố, file thô có hơn 2.000 dòng. Ta cần tổng hợp lại để dễ phân tích hơn.

Chạy lệnh:

```powershell
python -m src.pipeline.transform_step --chunk-size 1000
```

Tham số `--chunk-size 1000` nghĩa là chương trình đọc tối đa 1.000 dòng mỗi lần. Cách này giúp mô phỏng cách xử lý dữ liệu lớn: không cần nạp toàn bộ file vào bộ nhớ cùng lúc.

Sau bước transform, thư mục `data/processed/` có hai file.

#### `daily_weather_metrics.csv`

File này tổng hợp dữ liệu theo từng ngày và từng thành phố.

| city | date | observations | avg_temperature_c | min_temperature_c | max_temperature_c | avg_humidity_pct | total_precipitation_mm | max_wind_speed_kmh |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| da_nang | 2026-04-22 | 24 | 28.33 | 25.0 | 32.5 | 72.88 | 0.0 | 16.6 |
| ha_noi | 2026-04-22 | 24 | 28.93 | 25.0 | 34.5 | 81.62 | 0.6 | 21.0 |

#### `city_weather_summary.csv`

File này tổng hợp toàn bộ khoảng thời gian theo từng thành phố.

| city | observations | avg_temperature_c | min_temperature_c | max_temperature_c | avg_humidity_pct | total_precipitation_mm | max_wind_speed_kmh |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| da_nang | 744 | 28.92 | 24.2 | 37.2 | 74.30 | 27.8 | 22.8 |
| ha_noi | 744 | 26.59 | 19.8 | 35.2 | 82.58 | 311.6 | 22.4 |
| ho_chi_minh | 744 | 30.61 | 24.0 | 39.4 | 67.10 | 103.8 | 18.5 |

### Bước 3: Load và tạo workbook Excel

Khi đã có dữ liệu xử lý, chạy lệnh sau để tạo báo cáo Excel:

```powershell
node scripts/build_weather_workbook.mjs
```

Workbook được tạo tại:

```text
outputs/open-meteo-weather-pipeline-demo.xlsx
```

Bạn có thể mở file này bằng Microsoft Excel hoặc LibreOffice Calc.

---

## 6. Gợi ý kiểm tra kết quả

Sau khi chạy xong, hãy kiểm tra nhanh:

- File `data/raw/weather_hourly.csv` có nhiều dòng dữ liệu theo giờ.
- File `data/processed/daily_weather_metrics.csv` có dữ liệu theo từng ngày.
- File `data/processed/city_weather_summary.csv` có 3 dòng, tương ứng 3 thành phố.
- File Excel trong thư mục `outputs/` mở được và có biểu đồ.

Nếu muốn chạy lại từ đầu, bạn có thể chạy lại các lệnh ở mục 4. Pipeline sẽ ghi đè dữ liệu đầu ra.

---

## 7. Lỗi thường gặp

### Không kích hoạt được môi trường ảo trên PowerShell

Thông báo thường gặp:

```text
Execution of scripts is disabled on this system
UnauthorizedAccess
```

Cách xử lý:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process
.\.venv\Scripts\Activate.ps1
```

Lệnh trên chỉ áp dụng cho cửa sổ PowerShell hiện tại.

### Báo lỗi `ModuleNotFoundError`

Ví dụ:

```text
No module named 'src'
No module named 'pipeline'
```

Nguyên nhân thường là bạn đang đứng sai thư mục khi chạy lệnh.

Cách xử lý: quay lại thư mục gốc của dự án, nơi có `TUTORIAL.md`, rồi chạy lại lệnh dạng:

```powershell
python -m src.pipeline.main --past-days 31
```

### Không ghi được CSV hoặc Excel

Thông báo thường gặp:

```text
PermissionError: [WinError 5] Access is denied
Cannot overwrite data/processed/daily_weather_metrics.csv
```

Nguyên nhân thường là file CSV hoặc Excel đang mở.

Cách xử lý:

- Đóng các file trong Excel hoặc LibreOffice.
- Nếu vẫn lỗi, mở Task Manager và tắt tiến trình `EXCEL.EXE`.
- Chạy lại pipeline.

### Không chạy được lệnh `node`

Thông báo thường gặp:

```text
The term 'node' is not recognized
```

Cách xử lý:

- Cài Node.js từ <https://nodejs.org/>.
- Đóng rồi mở lại PowerShell.
- Chạy lại `node scripts/build_weather_workbook.mjs`.

Nếu chưa muốn cài Node.js, bạn vẫn có thể mở trực tiếp các file CSV trong `data/processed/`.

### Lỗi mạng khi gọi Open-Meteo API

Thông báo có thể liên quan đến:

- Timeout.
- HTTP 403.
- HTTP 429.
- HTTP 503.

Cách xử lý:

- Kiểm tra kết nối Internet.
- Chờ khoảng 15-30 giây rồi chạy lại.
- Giảm số ngày ở `--past-days` nếu cần thử nhanh.

### Nhập sai tên thành phố

Nếu nhập city key không được hỗ trợ, chương trình sẽ báo lỗi.

Chỉ dùng các giá trị sau:

```text
ho_chi_minh
ha_noi
da_nang
```

Ví dụ đúng:

```powershell
python -m src.pipeline.main --past-days 14 --cities ho_chi_minh ha_noi da_nang
```

---

## 8. Tóm tắt lệnh cần nhớ

| Mục đích | Lệnh |
| --- | --- |
| Cài thư viện | `pip install -r requirements.txt` |
| Chạy toàn bộ pipeline | `python -m src.pipeline.main --past-days 31 --chunk-size 1000` |
| Chạy riêng bước extract | `python -m src.pipeline.extract_step --past-days 31 --cities ho_chi_minh ha_noi da_nang` |
| Chạy riêng bước transform | `python -m src.pipeline.transform_step --chunk-size 1000` |
| Tạo workbook Excel | `node scripts/build_weather_workbook.mjs` |

