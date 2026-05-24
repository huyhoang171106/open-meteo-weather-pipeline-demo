# Open-Meteo Real Weather Data Pipeline

[![Python Version](https://img.shields.io/badge/python-3.8+-blue.svg)](https://www.python.org/)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D16-green.svg)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Dự án này xây dựng một pipeline dữ liệu thời tiết (ETL) hoàn chỉnh từ con số 0, sử dụng dữ liệu thực tế từ **Open-Meteo API**. Hệ thống tự động tải dữ liệu thời tiết theo giờ, xử lý phân tích theo mô hình chunk/batch để mô phỏng xử lý dữ liệu lớn, tổng hợp các chỉ số theo ngày/thành phố, và xuất báo cáo dưới dạng CSV cùng một bảng tính Excel sinh động (chứa cả biểu đồ và định dạng có điều kiện).

Nguồn dữ liệu: [Open-Meteo API](https://open-meteo.com/)

---

## 📸 Demo Dashboard

Dưới đây là hình ảnh giao diện báo cáo Excel được tạo tự động bởi pipeline:

![Excel Weather Dashboard](assets/excel_weather_dashboard.png)

---

## 🛠️ Quy trình Pipeline (ETL Workflow)

Pipeline được thiết kế theo đúng mô hình ETL chuẩn:

```mermaid
graph TD
    A["Open-Meteo API"] -->|Extract: Tải dữ liệu thô| B["data/raw/weather_hourly.csv"]
    B -->|Transform: Xử lý & Phân tích theo Chunk| C["Aggregation Engine"]
    C -->|Load: Ghi CSV kết quả| D["data/processed/"]
    D -->|Load: Tạo báo cáo Excel chuyên nghiệp| E["outputs/open-meteo-weather-pipeline-demo.xlsx"]
```

1. **Extract**: Gửi yêu cầu đến Open-Meteo Forecast API để lấy dữ liệu thời tiết theo giờ (nhiệt độ, độ ẩm, lượng mưa, tốc độ gió) của các thành phố được cấu hình và lưu vào `data/raw/weather_hourly.csv`.
2. **Transform**: Đọc dữ liệu CSV theo từng cụm (`chunk_size`) để giảm thiểu việc sử dụng bộ nhớ RAM (mô phỏng kỹ thuật xử lý Big Data). Tính toán nhiệt độ trung bình/lớn nhất/nhỏ nhất, tổng lượng mưa, độ ẩm trung bình và tốc độ gió lớn nhất theo ngày và theo thành phố.
3. **Load**: 
   - Ghi dữ liệu đã tổng hợp thành các file CSV sạch tại `data/processed/*.csv`.
   - Chạy script Node.js để tự động build báo cáo Excel (`.xlsx`) chuyên nghiệp với màu sắc trực quan, biểu đồ xu hướng và định dạng có điều kiện (conditional formatting).

---

## ⚙️ Hướng dẫn cài đặt

### Yêu cầu hệ thống
- **Python**: Phiên bản 3.8 trở lên
- **Node.js**: Phiên bản 16 trở lên (chỉ cần thiết nếu bạn muốn build workbook Excel `.xlsx`)

### Các bước cài đặt

1. **Clone repository:**
   ```bash
   git clone <your-repository-url>
   cd <repository-folder-name>
   ```

2. **Cấu hình môi trường ảo Python và cài đặt thư viện:**
   Trên Windows (PowerShell):
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```
   *Lưu ý: Dự án hiện chỉ sử dụng thư viện chuẩn của Python nên `requirements.txt` có thể để trống. Tuy nhiên, việc tạo môi trường ảo vẫn là thói quen tốt.*

3. **Cài đặt thư viện Node.js:**
   ```bash
   npm install
   ```

---

## 🚀 Chạy Pipeline

### 1. Thực thi ETL Pipeline (Python)

Chạy pipeline với các thông số mặc định (lấy dữ liệu của 31 ngày trước cho Hà Nội, TP. Hồ Chí Minh và Đà Nẵng):
```powershell
python -m src.pipeline.main --past-days 31
```

Tùy chỉnh số ngày, danh sách thành phố và kích thước chunk:
```powershell
python -m src.pipeline.main `
  --past-days 14 `
  --cities ho_chi_minh ha_noi da_nang `
  --chunk-size 1000
```

Các thành phố đang được hỗ trợ:
- `ho_chi_minh`
- `ha_noi`
- `da_nang`

Kết quả xuất ra:
- `data/raw/weather_hourly.csv`: Dữ liệu thô theo giờ.
- `data/processed/daily_weather_metrics.csv`: Dữ liệu tổng hợp theo ngày.
- `data/processed/city_weather_summary.csv`: Báo cáo tổng quan của từng thành phố.

### 2. Tạo Báo Cáo Excel (Node.js)

Sau khi chạy xong pipeline Python và có dữ liệu đã xử lý trong thư mục `data/processed`, chạy lệnh sau để build báo cáo Excel:
```powershell
npm run build:workbook
```

Báo cáo Excel sẽ được tạo tại:
`outputs/open-meteo-weather-pipeline-demo.xlsx`

---

## 📁 Cấu trúc thư mục

```text
.gitignore
package.json
package-lock.json
requirements.txt
README.md
TUTORIAL.md
assets/
  excel_weather_dashboard.png           # Ảnh minh họa báo cáo
data/
  raw/
    weather_hourly.csv                  # Dữ liệu thô (Git ignored)
  processed/
    daily_weather_metrics.csv           # Dữ liệu tổng hợp theo ngày (Git ignored)
    city_weather_summary.csv            # Dữ liệu tổng quan theo thành phố (Git ignored)
outputs/
  open-meteo-weather-pipeline-demo.xlsx # Báo cáo Excel kết quả (Git ignored)
scripts/
  build_weather_workbook.mjs            # Script JS tạo workbook Excel bằng ExcelJS
src/
  __init__.py
  pipeline/
    __init__.py
    config.py                           # Cấu hình đường dẫn dữ liệu
    extract.py                          # Tải dữ liệu từ Open-Meteo API
    transform.py                        # Xử lý tổng hợp dữ liệu theo chunk
    load.py                             # Ghi dữ liệu ra file CSV
    main.py                             # Điều phối chạy toàn bộ pipeline
```

---

## 📝 Tài liệu chi tiết thêm
Nếu bạn muốn học chi tiết từng bước xây dựng pipeline này và cách thức hoạt động của từng hàm, hãy tham khảo [TUTORIAL.md](TUTORIAL.md).
