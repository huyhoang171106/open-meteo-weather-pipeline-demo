# Demo Big Data Pipeline voi Google Sheets

Demo nay di tu zero den hero: tao du lieu gia lap, xu ly theo batch, tong hop metric, va day ket qua len Google Spreadsheet neu ban cau hinh Google Service Account.

## Pipeline gom nhung gi

1. **Extract**: sinh du lieu event gia lap vao `data/raw/events.csv`.
2. **Transform**: doc CSV theo chunk de mo phong cach xu ly big data don gian.
3. **Aggregate**: tinh doanh thu, so order, active users theo ngay va theo kenh.
4. **Load**: ghi ra `data/processed/*.csv`; neu co Google credentials thi sync vao Google Sheets.

## Cai dat

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

## Chay demo local

```powershell
python -m src.pipeline.main --rows 50000
```

Sau khi chay, xem output tai:

- `data/raw/events.csv`
- `data/processed/daily_metrics.csv`
- `data/processed/channel_metrics.csv`

## Sync len Google Sheets

1. Tao Google Cloud service account.
2. Bat Google Sheets API.
3. Tai file JSON credentials ve `credentials/service-account.json`.
4. Tao mot Google Spreadsheet va share quyen edit cho email cua service account.
5. Copy `.env.example` thanh `.env`, dien `SPREADSHEET_ID`.

```powershell
Copy-Item .env.example .env
notepad .env
python -m src.pipeline.main --rows 50000 --sync-sheets
```

Pipeline se tao/cap nhat 2 worksheet:

- `daily_metrics`
- `channel_metrics`

## Tao workbook mau de import thu cong

Neu chua cau hinh Google Service Account, ban van co the tao workbook mau tu output CSV:

```powershell
python -m src.pipeline.main --rows 50000
node scripts/build_google_sheet_workbook.mjs
```

File se nam o `outputs/big-data-google-sheets-demo.xlsx` va co the import vao Google Sheets bang menu **File > Import**.

## Cau truc project

```text
src/pipeline/
  config.py      # Doc cau hinh tu env
  extract.py     # Sinh raw event data
  transform.py   # Aggregate theo chunk
  load.py        # Ghi CSV va Google Sheets
  main.py        # CLI orchestration
```

## Thu voi data lon hon

```powershell
python -m src.pipeline.main --rows 1000000 --chunk-size 25000
```

Day khong phai Spark/Hadoop that, nhung no minh hoa dung tu duy pipeline big data co ban: batch input, streaming transform, idempotent output, va data mart de stakeholder xem truc tiep tren Google Spreadsheet.
