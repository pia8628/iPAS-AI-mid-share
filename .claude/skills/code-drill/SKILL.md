---
name: code-drill
description: 為 iPAS AI 應用規劃師（中級）科目二的程式題（Pandas／Scikit-learn／Seaborn／SciPy／PySpark／pseudocode 辨識）產生讀碼練習卷，每題答案必須用 Python 實際執行驗證後才寫入。當使用者輸入「/code-drill」、「程式題」、「刷 Pandas」、「練讀碼」時啟動。輸入格式：主題 [題數]（例：code-drill Pandas聚合 10題）。
---

# code-drill：科目二程式題練習 SOP

科目二有 **24–28% 的分數（12–14 題）掛在讀碼判讀上**（見 [[01-考點權重表]] 第二節）。這是科目二能否過 70 分的勝負手，且無法靠概念筆記練成——只能刷題。

本 skill 產生讀碼練習卷，**核心鐵則：每一題的答案都必須用 Python 實際跑過驗證**。LLM 對 Pandas／sklearn API 行為的記憶不可靠，憑印象出題會產出錯題，而錯題比不練更糟。

## 觸發方式

- `/code-drill {主題} [題數]`
- 使用者說「程式題」「刷 Pandas」「練讀碼」＋主題
- 未指定題數 → 預設 10 題。

## 真題考過的 API 範圍（出題必須落在此範圍內或其鄰近）

| 主題 | 真題考過的具體 API | 真題足跡 |
|:---|:---|:---|
| `Pandas基礎` | `describe()`、`isna()`／`isnull()`、`info()`、dtype 為何是 float64 | 📜114-2 Q2,43,48,49 |
| `Pandas清理` | `fillna(mean/median/max)`、`astype(int)` vs `astype('Int64')`、`read_csv(chunksize=/dtype=/nrows=/usecols=)` | 📜114-2 Q44；115-1 Q12,41 |
| `Pandas聚合` | `groupby().sum()/max()/count()/mean()`、`nlargest()`、`value_counts()`、布林索引 | 📜115-1 Q45,46；114-2 Q45 |
| `Pandas合併` | `merge(on=, how=inner/outer/left)`、`concat(axis=)`、`join()`、`pd.melt()` | 📜115-1 Q47；114-2 Q46 |
| `sklearn前處理` | `StandardScaler().fit()` vs `.transform()` vs `.fit_transform()`、`train_test_split` | 📜115-1 Q48 |
| `sklearn建模` | `LogisticRegression().fit(X, y)` 參數順序、`LinearRegression`、`.coef_`／`.intercept_` | 📜115-1 Q49；114-2 Q50 |
| `sklearn評估` | `confusion_matrix` 的列／行含義、`f1_score(average='weighted'/'macro')` | 📜115-1 Q50 |
| `視覺化` | `sns.barplot`／`countplot`／`lineplot`／`histplot`、`.plot(kind='bar')`、`estimator=sum` | 📜114-2 Q45,46,47 |
| `統計套件` | `poisson.pmf()` vs `poisson.cdf()`、`sm.OLS(y, X).fit()`、`summary()` 判讀 | 📜114-2 Q42,50 |
| `PySpark` | `DataFrame.agg({'col':'stddev'})`、`RDD.aggregate()`、為何不可 `collect()` | 📜115-1 Q21 |
| `Python陷阱` | 可變預設參數（mutable default argument）、淺拷貝／深拷貝 | 📜115-1 Q39 |
| `pseudocode辨識` | 看虛擬碼認演算法：KNN／K-means／LOOCV／K-fold／階層式分群／DBSCAN | 📜114-2 Q40,41；115-1 Q40 |

## 鐵則（不可違反）

1. **答案必須實跑驗證**。第二階段寫入前，**每一題**都要在 `程式題庫/verify/` 產生對應 `.py` 並用 Bash 執行，把實際輸出貼進詳解。跑不出來或結果與預期不符的題目**直接捨棄**，不得憑推測寫答案。
2. **`pseudocode辨識` 與 `PySpark` 兩類例外**：pseudocode 無法執行；PySpark 環境通常不可用。這兩類改為**引用真題原題或其變形**，並在詳解標 `📜 真題`，且**不得自創**超出真題範圍的新題。
3. **兩段式執行**：第一階段只提案不寫檔；核准後才進入驗證與寫入。
4. **版本聲明**：詳解須註明驗證所用的套件版本（`pandas`／`scikit-learn`／`seaborn`）。真題以 Pandas 2 以上為準（📜115-1 Q41 明載）。
5. 只新增檔案到 `程式題庫/`，不修改既有筆記。
6. 語言：繁體中文（台灣用語）。不執行 git 指令。
7. 遇到規則沒涵蓋的情況，停下來問使用者。

## 第一階段：提案（不寫任何檔案）

1. **環境檢查**：跑一次
   ```bash
   python -c "import pandas, sklearn, seaborn, scipy, statsmodels; print(pandas.__version__, sklearn.__version__, seaborn.__version__)"
   ```
   缺套件 → 回報並詢問是否 `pip install`。建議在 repo 根目錄建 `.venv` 虛擬環境（已列入 `.gitignore`）。
   - 每次開工都實跑這一行確認，不要相信上一次的紀錄。
   - Windows 終端中文亂碼時，執行前加 `PYTHONIOENCODING=utf-8`。
   - 繪圖題驗證要先 `matplotlib.use('Agg')`（無視窗環境）。
   - 版本顯示差異要寫進詳解：pandas 3.0 的字串欄 dtype 顯示 `str`，1.x／2.x 顯示 `object`；`value_counts()` 在 3.0 會多印索引名與 `Name: count`。數字行為各版一致，差別只在顯示。
2. **主題定位**：對應到上表的主題列，取出該主題的真題足跡。
3. **取材盤點**：
   - 真題原題（可直接取用／變形）
   - `錯題筆記/` 中該主題的錯題（**必須**至少出 2 題變形）
   - 該主題可延伸的鄰近 API（不得離真題範圍太遠）
4. **配題結構**：真題／變形 ≥ 40%；每題須指定「考的是哪個判斷」（不是哪個 API）。
5. **預計檔名**：`程式題庫/{YYMMDD}_程式題_{主題}.md`＋ `程式題庫/verify/{YYMMDD}_{主題}.py`
6. 輸出提案（配題表＋取材清單＋檔名），**停下來等核准**。

## 第二階段：驗證與寫入（需核准後執行）

### 步驟 A：先寫驗證腳本並執行

在 `程式題庫/verify/{YYMMDD}_{主題}.py` 寫一支腳本，對每題：

- 建構題目用的最小 DataFrame／資料（固定 `random_state`／固定資料，確保可重現）
- 逐一執行**四個選項**的程式碼（用 `try/except` 包住，錯的選項會拋例外或給錯結果——這正是詳解要寫的內容）
- 印出每個選項的實際行為

範例骨架：

```python
import pandas as pd, traceback
print("pandas", pd.__version__)

df = pd.DataFrame({...})  # 固定資料

def probe(label, fn):
    try:
        print(f"[{label}] ->", repr(fn()))
    except Exception as e:
        print(f"[{label}] !! {type(e).__name__}: {e}")

print("=== Q1 ===")
probe("A", lambda: df.sort_values('Revenue', ascending=False).head(3)['CustomerID'])
probe("B", lambda: df.groupby('CustomerID')['Revenue'].max().head(3))
probe("C", lambda: df.groupby('CustomerID')['Revenue'].sum().nlargest(3))
probe("D", lambda: df.value_counts('CustomerID').head(3))
```

用 Bash 執行，**把實際輸出保留下來**。任何一題的實際結果與預期答案不符 → 修正題目或捨棄該題，不得硬寫。

### 步驟 B：寫入題卷

`程式題庫/{YYMMDD}_程式題_{主題}.md`：

```yaml
---
最後修正日期: YYYY-MM-DD
狀態(未作答/已作答/已歸檔): 未作答
分數:
驗證環境: pandas X.X.X / scikit-learn X.X.X / seaborn X.X.X
驗證腳本: 程式題庫/verify/{YYMMDD}_{主題}.py
---
```

- **①試題卷**：情境敘述＋資料欄位說明＋題目（對齊真題：常見「請根據此資料情境回答第 X~Y 題」的題組形式）。每題下方 `作答：`
- `---`
- **②答案與詳解卷**，每題含：
  - 答案
  - **實跑輸出**（貼驗證腳本的實際結果，用 code block）
  - 逐選項說明：**每個錯誤選項錯在哪**（拋什麼例外／回傳什麼錯結果）
  - 來源標記（📜 真題／📖 指引）
  - 考點連結 `[[筆記名]]`

### 步驟 C：收尾

1. 更新 `00-備考總覽.md` 儀表板的「程式題 X 卷」。
2. **完工回報**：檔案路徑＋驗證通過題數／捨棄題數＋套件版本＋涵蓋 API 清單。

## 干擾選項的四種設計模式

出新題時直接套用。四種都可以實跑驗證。

| 模式 | 定義 | 實例 |
|:---:|:---|:---|
| ① 一步之遙 | 前面全對，最後一個方法用錯，是最像正解的錯誤 | `groupby().sum().tail(3)`：分組、加總都對，敗在 `tail` 拿的是表尾三列，不是最大三名 |
| ② 位置與名次 | `head`／`tail`／`sort_values` 的預設方向與排序依據 | `head(3)` 取的是分組鍵字母序的前三，與數值高低無關；`sort_values` 預設升冪，配 `head(3)` 拿到最小三筆 |
| ③ 單位錯了 | 少了 `groupby`，統計單位還是「筆」不是「組」 | 沒分組就 `sort_values().head(3)`，答的是三筆訂單，不是三個品類 |
| ④ 詞性錯了 | 把 A 概念的名詞安到 B 上 | p 值被說成「差距 26.1 秒」（p 是機率，沒有單位）；`how='inner'` 對不到的列被說成「填入預設值」（實際是整列消失） |

題目資料必須讓錯誤選項真的算錯。要考 `mean` 與 `sum` 的差別，資料就要讓平均榜前三與總額榜前三完全不同；要考 `chunksize` 的加權，最後一塊就要列數不足。否則干擾選項也會算對，題目失效。

## 品質標準

- 🔴 **禁止洩答**：試題區的四個選項**一律不得使用粗體 `**`／`<strong>`／任何強調標記**（含選項內部的局部強調）。粗體只准出現在「答案與詳解」區（`<details>` 內或答案卷）。正解被粗體標出＝這題直接作廢。
- **每個錯誤選項都要能說出「實際跑會發生什麼」**。真題的干擾項多半是「語法看起來合理但實際會拋錯或算出別的東西」（如 `df['Category' == 'Electronics']`、`fit_transform(scaler)`），詳解必須點破這一點，這才是讀碼題的訓練價值。
- 題目資料要小（3–10 列），讓人能**心算驗證**，不是背 API。
- 題組形式優先（一份資料出 3–5 題），對齊真題。
- 不出「這個 API 的參數全名是什麼」這類純記憶題；要出「這段程式跑完 `row2['tags']` 是什麼」這類**要推理執行結果**的題。
