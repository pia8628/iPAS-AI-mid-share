"""把 Source/ 下的 PDF 逐頁抽成文字檔，放進 Source/Z.原文文字/。

每一頁前面會加一行 <<<PAGE n>>>（n 是 PDF 的實體頁碼），
guide-digest 等 skill 靠這個標記定位頁碼範圍。

用法（在 repo 根目錄）：
    pip install pypdf
    python tools/pdf_to_text.py            # 轉換 Source/ 下所有還沒轉過的 PDF
    python tools/pdf_to_text.py --force    # 全部重轉

輸出檔名：{前綴}_{原檔名}.txt
前綴依 PDF 所在資料夾決定：資料夾名稱含「科目一」是 科一，含「科目二」是 科二，其餘是 共同。
掃描版 PDF（整頁是圖片）抽不出文字，要先做 OCR。
"""

import sys
from pathlib import Path

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "Source"
OUT = SOURCE / "Z.原文文字"


def prefix_for(pdf: Path) -> str:
    folder = pdf.parent.name
    if "科目一" in folder:
        return "科一"
    if "科目二" in folder:
        return "科二"
    return "共同"


def convert(pdf: Path, target: Path) -> tuple[int, int]:
    reader = PdfReader(str(pdf))
    parts = []
    empty = 0
    for number, page in enumerate(reader.pages, start=1):
        text = page.extract_text() or ""
        if not text.strip():
            empty += 1
        parts.append(f"\n<<<PAGE {number}>>>\n{text}")
    target.write_text("".join(parts), encoding="utf-8", newline="\n")
    return len(reader.pages), empty


def main() -> int:
    force = "--force" in sys.argv
    if not SOURCE.is_dir():
        print(f"找不到 {SOURCE}，請先建立 Source/ 並放入 PDF。")
        return 1
    OUT.mkdir(exist_ok=True)
    pdfs = sorted(p for p in SOURCE.rglob("*.pdf") if OUT not in p.parents)
    if not pdfs:
        print("Source/ 下沒有 PDF。")
        return 1
    for pdf in pdfs:
        target = OUT / f"{prefix_for(pdf)}_{pdf.stem}.txt"
        if target.exists() and not force:
            print(f"略過（已存在）：{target.name}")
            continue
        pages, empty = convert(pdf, target)
        note = f"，其中 {empty} 頁沒有文字（可能是掃描頁或純圖片）" if empty else ""
        print(f"完成：{target.name}（{pages} 頁{note}）")
    return 0


if __name__ == "__main__":
    sys.exit(main())
